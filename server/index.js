import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import mammoth from 'mammoth';
import puppeteer from 'puppeteer';
import mysql from 'mysql2/promise';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;
const JWT_SECRET = process.env.JWT_SECRET || 'change_me_secret';

const UPLOADS_DIR = path.resolve('uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'document_assurance',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

async function initSchema() {
  const conn = await pool.getConnection();
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(150) NOT NULL,
        email VARCHAR(200) NOT NULL,
        role ENUM('ADMIN','UTILISATEUR') NOT NULL DEFAULT 'UTILISATEUR',
        actif TINYINT(1) NOT NULL DEFAULT 1,
        date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        derniere_connexion DATETIME NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    await conn.query(`
      CREATE TABLE IF NOT EXISTS documents (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nom_document VARCHAR(200) NOT NULL,
        modele VARCHAR(100) NOT NULL,
        description TEXT NULL,
        fichier_path VARCHAR(500) NOT NULL,
        taille_fichier INT NOT NULL,
        date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        cree_par_user_id INT NOT NULL,
        actif TINYINT(1) NOT NULL DEFAULT 1,
        FOREIGN KEY (cree_par_user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    await conn.query(`
      CREATE TABLE IF NOT EXISTS acces_documents (
        document_id INT NOT NULL,
        utilisateur_id INT NULL,
        role ENUM('ADMIN','UTILISATEUR') NULL,
        can_read TINYINT(1) NOT NULL DEFAULT 1,
        can_print TINYINT(1) NOT NULL DEFAULT 1,
        FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
        FOREIGN KEY (utilisateur_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX (document_id),
        INDEX (utilisateur_id),
        INDEX (role)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    await conn.query(`
      CREATE TABLE IF NOT EXISTS impressions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        utilisateur_id INT NOT NULL,
        document_id INT NOT NULL,
        numero_enregistrement VARCHAR(100) NOT NULL,
        numero_impression INT NOT NULL,
        motif TEXT NULL,
        commentaire TEXT NULL,
        date_heure DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (utilisateur_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
        INDEX (document_id, numero_enregistrement)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    await conn.query(`
      CREATE TABLE IF NOT EXISTS action_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        utilisateur_id INT NULL,
        utilisateur_nom VARCHAR(150) NOT NULL,
        action ENUM('CONNEXION','DECONNEXION','UPLOAD_DOCUMENT','SUPPRESSION_DOCUMENT','IMPRESSION','REIMPRESSION','CREATION_UTILISATEUR','MODIFICATION_UTILISATEUR','DESACTIVATION_UTILISATEUR','RESET_MOT_DE_PASSE') NOT NULL,
        details TEXT NULL,
        adresse_ip VARCHAR(64) NOT NULL,
        date_heure DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (utilisateur_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    await conn.query(`
      CREATE TABLE IF NOT EXISTS connexion_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        utilisateur_id INT NULL,
        utilisateur_nom VARCHAR(150) NOT NULL,
        adresse_ip VARCHAR(64) NOT NULL,
        date_heure DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        succes TINYINT(1) NOT NULL,
        motif_echec TEXT NULL,
        FOREIGN KEY (utilisateur_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    const [rows] = await conn.query(`SELECT COUNT(*) AS c FROM users`);
    if (rows[0].c === 0) {
      const hash = await bcrypt.hash('admin123', 10);
      await conn.query(
        `INSERT INTO users (username, password_hash, full_name, email, role, actif) VALUES (?,?,?,?,?,1)`,
        ['admin1', hash, 'Administrateur', 'admin@example.com', 'ADMIN']
      );
      console.log('Admin seeded: username=admin1, password=admin123');
    }
  } finally {
    conn.release();
  }
}

function paginatedResponse(content, page, size, totalElements) {
  const totalPages = Math.ceil(totalElements / size);
  return { content, page, size, totalElements, totalPages };
}

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Non authentifié' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ message: 'Token invalide' });
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) return res.status(403).json({ message: 'Accès interdit' });
    next();
  };
}

async function logAction(conn, utilisateur_id, utilisateur_nom, action, details, ip) {
  await conn.query(
    `INSERT INTO action_logs (utilisateur_id, utilisateur_nom, action, details, adresse_ip) VALUES (?,?,?,?,?)`,
    [utilisateur_id, utilisateur_nom, action, details || null, ip]
  );
}

async function logConnexion(conn, utilisateur_id, utilisateur_nom, ip, succes, motif) {
  await conn.query(
    `INSERT INTO connexion_logs (utilisateur_id, utilisateur_nom, adresse_ip, succes, motif_echec) VALUES (?,?,?,?,?)`,
    [utilisateur_id || null, utilisateur_nom, ip, succes ? 1 : 0, motif || null]
  );
}

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {};
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query(`SELECT * FROM users WHERE username = ?`, [username]);
    if (!rows.length) {
      await logConnexion(conn, null, username || '', ip, false, 'Utilisateur inexistant');
      return res.status(401).json({ message: 'Identifiants incorrects' });
    }
    const user = rows[0];
    if (!user.actif) {
      await logConnexion(conn, user.id, user.username, ip, false, 'Utilisateur désactivé');
      return res.status(403).json({ message: 'Compte désactivé' });
    }
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      await logConnexion(conn, user.id, user.username, ip, false, 'Mot de passe incorrect');
      return res.status(401).json({ message: 'Identifiants incorrects' });
    }
    const expiresInSec = 60 * 60 * 8; // 8h
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: expiresInSec });
    const expiresAt = new Date(Date.now() + expiresInSec * 1000).toISOString();
    await conn.query(`UPDATE users SET derniere_connexion = NOW() WHERE id = ?`, [user.id]);
    await logConnexion(conn, user.id, user.username, ip, true, null);
    res.json({
      token,
      user: {
        id: String(user.id),
        username: user.username,
        fullName: user.full_name,
        role: user.role,
        email: user.email,
      },
      expiresAt,
    });
  } catch (e) {
    res.status(500).json({ message: 'Erreur serveur' });
  } finally {
    conn.release();
  }
});

app.post('/api/auth/logout', authMiddleware, async (req, res) => {
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  const conn = await pool.getConnection();
  try {
    await logAction(conn, req.user.id, req.user.username, 'DECONNEXION', null, ip);
    res.json({ message: 'Déconnecté' });
  } finally {
    conn.release();
  }
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext);
    const fname = `${base}-${Date.now()}${ext}`;
    cb(null, fname);
  },
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') cb(null, true);
    else cb(new Error('Format non supporté'));
  },
});

app.get('/api/documents', authMiddleware, async (req, res) => {
  const page = Number(req.query.page || 0);
  const size = Number(req.query.size || 20);
  const modele = req.query.modele;
  const nom = req.query.nom;
  const offset = page * size;
  const conn = await pool.getConnection();
  try {
    let where = 'WHERE 1=1';
    const params = [];
    if (modele) {
      where += ' AND modele = ?';
      params.push(modele);
    }
    if (nom) {
      where += ' AND nom_document LIKE ?';
      params.push(`%${nom}%`);
    }
    // utilisateurs can only see active docs
    if (req.user.role !== 'ADMIN') {
      where += ' AND actif = 1';
    }
    const [countRows] = await conn.query(`SELECT COUNT(*) AS c FROM documents ${where}`, params);
    const [rows] = await conn.query(
      `SELECT d.*, u.username AS cree_par_username
       FROM documents d JOIN users u ON u.id = d.cree_par_user_id
       ${where} ORDER BY d.date_creation DESC LIMIT ? OFFSET ?`,
      [...params, size, offset]
    );
    const content = rows.map((r) => ({
      id: String(r.id),
      nomDocument: r.nom_document,
      modele: r.modele,
      description: r.description || undefined,
      dateCreation: new Date(r.date_creation).toISOString(),
      dateModification: new Date(r.date_modification).toISOString(),
      tailleFichier: r.taille_fichier,
      creePar: r.cree_par_username,
      actif: !!r.actif,
    }));
    res.json(paginatedResponse(content, page, size, countRows[0].c));
  } catch (e) {
    res.status(500).json({ message: 'Erreur serveur' });
  } finally {
    conn.release();
  }
});

// Documents disponibles pour l'utilisateur connecté (via acces_documents)
app.get('/api/documents/disponibles', authMiddleware, async (req, res) => {
  const page = Number(req.query.page || 0);
  const size = Number(req.query.size || 20);
  const nom = req.query.nom;
  const offset = page * size;
  const conn = await pool.getConnection();
  try {
    let where = 'WHERE d.actif = 1';
    const params = [];
    if (nom) {
      where += ' AND d.nom_document LIKE ?';
      params.push(`%${nom}%`);
    }
    // ADMIN: voit tout
    if (req.user.role === 'ADMIN') {
      where = 'WHERE 1=1' + (nom ? ' AND d.nom_document LIKE ?' : '');
    } else {
      // UTILISATEUR: documents avec entrée explicite dans acces_documents (par user ou par rôle)
      where += ` AND (
        EXISTS (
          SELECT 1 FROM acces_documents ad 
          WHERE ad.document_id = d.id 
            AND (ad.utilisateur_id = ? OR ad.role = 'UTILISATEUR')
            AND ad.can_read = 1
        )
        OR NOT EXISTS (SELECT 1 FROM acces_documents ad2 WHERE ad2.document_id = d.id)
      )`;
      params.push(req.user.id);
    }
    const [countRows] = await conn.query(`SELECT COUNT(*) AS c FROM documents d ${where}`, params);
    const [rows] = await conn.query(
      `SELECT d.*, u.username AS cree_par_username
       FROM documents d JOIN users u ON u.id = d.cree_par_user_id
       ${where} ORDER BY d.date_creation DESC LIMIT ? OFFSET ?`,
      [...params, size, offset]
    );
    const content = rows.map((r) => ({
      id: String(r.id),
      nomDocument: r.nom_document,
      modele: r.modele,
      description: r.description || undefined,
      dateCreation: new Date(r.date_creation).toISOString(),
      dateModification: new Date(r.date_modification).toISOString(),
      tailleFichier: r.taille_fichier,
      creePar: r.cree_par_username,
      actif: !!r.actif,
    }));
    res.json(paginatedResponse(content, page, size, countRows[0].c));
  } catch (e) {
    res.status(500).json({ message: 'Erreur serveur' });
  } finally {
    conn.release();
  }
});

app.post('/api/documents', authMiddleware, requireRole('ADMIN'), upload.single('fichier'), async (req, res) => {
  const { nom_document, modele, description } = req.body || {};
  const file = req.file;
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  if (!file || !nom_document || !modele) {
    return res.status(400).json({ message: 'Champs manquants' });
  }
  const conn = await pool.getConnection();
  try {
    await conn.query(
      `INSERT INTO documents (nom_document, modele, description, fichier_path, taille_fichier, cree_par_user_id, actif) 
       VALUES (?,?,?,?,?,?,1)`,
      [nom_document, modele, description || null, file.path, file.size, req.user.id]
    );
    const [docRow] = await conn.query(`SELECT LAST_INSERT_ID() AS id`);
    const docId = docRow[0].id;
    await logAction(conn, req.user.id, req.user.username, 'UPLOAD_DOCUMENT', `Document ${nom_document} (${modele})`, ip);
    res.json({
      id: String(docId),
      nomDocument: nom_document,
      modele,
      description: description || undefined,
      dateCreation: new Date().toISOString(),
      dateModification: new Date().toISOString(),
      tailleFichier: file.size,
      creePar: req.user.username,
      actif: true,
    });
  } catch (e) {
    res.status(500).json({ message: 'Erreur serveur' });
  } finally {
    conn.release();
  }
});

app.delete('/api/documents/:id', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query(`SELECT * FROM documents WHERE id = ?`, [id]);
    if (!rows.length) return res.status(404).json({ message: 'Introuvable' });
    const doc = rows[0];
    await conn.query(`DELETE FROM documents WHERE id = ?`, [id]);
    try { fs.unlinkSync(doc.fichier_path); } catch(err) {}
    await logAction(conn, req.user.id, req.user.username, 'SUPPRESSION_DOCUMENT', `Document ${doc.nom_document}`, ip);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ message: 'Erreur serveur' });
  } finally {
    conn.release();
  }
});

app.get('/api/documents/:id/download', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query(`SELECT * FROM documents WHERE id = ?`, [id]);
    if (!rows.length) return res.status(404).json({ message: 'Introuvable' });
    const doc = rows[0];
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(doc.fichier_path)}"`);
    fs.createReadStream(doc.fichier_path).pipe(res);
  } finally {
    conn.release();
  }
});




// Récupération d'un document par ID (infos, sans fichier) - accessible à tous les utilisateurs
app.get('/api/documents/:id', authMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query(`SELECT d.*, u.username AS cree_par_username FROM documents d JOIN users u ON u.id = d.cree_par_user_id WHERE d.id = ?`, [id]);
    if (!rows.length) return res.status(404).json({ message: 'Introuvable' });
    const r = rows[0];
    if (req.user.role !== 'ADMIN' && !r.actif) {
      return res.status(403).json({ message: 'Document inactif' });
    }
    const doc = {
      id: String(r.id),
      nomDocument: r.nom_document,
      modele: r.modele,
      description: r.description || undefined,
      dateCreation: new Date(r.date_creation).toISOString(),
      dateModification: new Date(r.date_modification).toISOString(),
      tailleFichier: r.taille_fichier,
      creePar: r.cree_par_username,
      actif: !!r.actif,
    };
    res.json(doc);
  } catch (e) {
    res.status(500).json({ message: 'Erreur serveur' });
  } finally {
    conn.release();
  }
});

app.get('/api/impressions/check', authMiddleware, async (req, res) => {
  const modeleId = Number(req.query.modele_id);
  const numero = String(req.query.numero_enregistrement || '');
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query(
      `SELECT COUNT(*) AS c FROM impressions WHERE document_id = ? AND numero_enregistrement = ?`,
      [modeleId, numero]
    );
    res.json({ isReprint: rows[0].c > 0 });
  } finally {
    conn.release();
  }
});




// Ajoutez cette fonction utilitaire AVANT les routes (après vos imports)
function getOrCreateUserFolder(username) {
  const userFolder = path.resolve(UPLOADS_DIR, username);
  if (!fs.existsSync(userFolder)) {
    fs.mkdirSync(userFolder, { recursive: true });
    console.log(`Dossier utilisateur créé : ${userFolder}`);
  }
  return userFolder;
}

// Route d'impression CORRIGÉE
app.post('/api/impressions', authMiddleware, async (req, res) => {
  const { modele_id, numero_enregistrement, motif_reimpression, commentaire } = req.body || {};
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  
  if (!modele_id) {
    return res.status(400).json({ message: 'ID du document requis' });
  }

  let conn = null;
  let alreadyPrinted = false;
  let doc = null;
  
  try {
    conn = await pool.getConnection();
    
    // 1. Récupérer le document depuis la base
    const [docs] = await conn.query(`SELECT * FROM documents WHERE id = ?`, [Number(modele_id)]);
    if (!docs.length) {
      return res.status(404).json({ message: 'Document introuvable' });
    }
    doc = docs[0];
    
    // 2. Vérifier si c'est une réimpression
    const [existsRows] = await conn.query(
      `SELECT 1 FROM impressions WHERE document_id = ? AND numero_enregistrement = ? LIMIT 1`,
      [doc.id, numero_enregistrement || 'N/A']
    );
    alreadyPrinted = existsRows.length > 0;
    
    // 3. Générer le numéro d'impression
    const [last] = await conn.query(`SELECT MAX(numero_impression) AS maxn FROM impressions WHERE document_id = ?`, [doc.id]);
    const numeroImpression = (last[0].maxn || 0) + 1;
    
    // 4. Lire et convertir le DOCX en HTML
    if (!fs.existsSync(doc.fichier_path)) {
      return res.status(404).json({ message: 'Fichier document introuvable sur le serveur' });
    }
    
    const buffer = fs.readFileSync(doc.fichier_path);
    const { value: htmlContent } = await mammoth.convertToHtml({ buffer });
    
    // 5. Créer le HTML avec watermark
    const date = new Date();
    const dateStr = date.toLocaleDateString('fr-FR');
    const timeStr = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    
    const html = `
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            body { font-family: Arial, sans-serif; color: #000; margin: 0; padding: 0; }
            .content { padding: 24px; }
            .watermark {
              position: fixed;
              top: 40%;
              left: 50%;
              transform: translate(-50%, -50%) rotate(-30deg);
              opacity: 0.12;
              font-size: 72px;
              font-weight: bold;
              color: #000;
              pointer-events: none;
              z-index: 0;
            }
            .content * { position: relative; z-index: 1; }
            .signature {
              margin-top: 40px;
              padding: 20px;
              border-top: 2px solid #000;
              text-align: center;
              background: #f9f9f9;
            }
            .signature p {
              margin: 5px 0;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="watermark">Signé par ${req.user.username}</div>
          <div class="content">
            ${htmlContent}
            <div class="signature">
              <p><strong>Signature :</strong> ${req.user.username}</p>
              <p><strong>Date :</strong> ${dateStr} à ${timeStr}</p>
              <p><strong>N° Enregistrement :</strong> ${numero_enregistrement || 'N/A'}</p>
              <p><strong>N° Impression :</strong> ${numeroImpression}</p>
            </div>
          </div>
        </body>
      </html>
    `;
    
    // 6. Générer le PDF avec Puppeteer
    console.log('Génération PDF en cours...');
    const browser = await puppeteer.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    
    const pdfBuffer = await page.pdf({
      format: 'A4',
      margin: { top: '40px', bottom: '40px', left: '20px', right: '20px' },
      printBackground: true,
    });
    
    await browser.close();
    console.log('PDF généré avec succès');
    
    // 7. Créer le dossier utilisateur et sauvegarder le PDF
    const userFolder = getOrCreateUserFolder(req.user.username);
    
    // Générer un nom de fichier unique
    const cleanDocName = doc.nom_document.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_-]/g, '');
    const pdfFilename = `${cleanDocName}_${Date.now()}_IMP${numeroImpression}.pdf`;
    const pdfPath = path.join(userFolder, pdfFilename);
    
    // Sauvegarder le PDF sur le serveur
    fs.writeFileSync(pdfPath, pdfBuffer);
    console.log(`PDF sauvegardé : ${pdfPath}`);
    
    // 8. Enregistrer dans la base de données
    await conn.query(
      `INSERT INTO impressions (utilisateur_id, document_id, numero_enregistrement, numero_impression, motif, commentaire, date_heure) 
       VALUES (?,?,?,?,?,?,NOW())`,
      [req.user.id, doc.id, numero_enregistrement || 'N/A', numeroImpression, motif_reimpression || null, commentaire || null]
    );
    
    // 9. Logger l'action
    await logAction(conn, req.user.id, req.user.username, alreadyPrinted ? 'REIMPRESSION' : 'IMPRESSION', `Doc ${doc.nom_document}`, ip);
    
    // 10. Envoyer le PDF à l'utilisateur
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${pdfFilename}"`);
    res.send(pdfBuffer);
    
  } catch (e) {
    console.error('❌ Erreur impression:', e);
    
    // Logging d'erreur même en cas d'échec
    if (conn && doc) {
      try {
        await logAction(
          conn, 
          req.user.id, 
          req.user.username, 
          alreadyPrinted ? 'ERREUR_REIMPRESSION' : 'ERREUR_IMPRESSION', 
          `Doc ${doc.nom_document} - ${e.message}`, 
          ip
        );
      } catch (logErr) {
        console.error('Erreur logging:', logErr);
      }
    }
    
    res.status(500).json({ 
      message: 'Erreur lors de la génération du PDF', 
      error: process.env.NODE_ENV === 'development' ? e.message : undefined 
    });
  } finally {
    if (conn) {
      conn.release();
    }
  }
});

app.get('/api/logs/actions', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const page = Number(req.query.page || 0);
  const size = Number(req.query.size || 50);
  const offset = page * size;
  const conn = await pool.getConnection();
  try {
    const [countRows] = await conn.query(`SELECT COUNT(*) AS c FROM action_logs`);
    const [rows] = await conn.query(
      `SELECT * FROM action_logs ORDER BY date_heure DESC LIMIT ? OFFSET ?`,
      [size, offset]
    );
    const content = rows.map((r) => ({
      id: String(r.id),
      utilisateurId: r.utilisateur_id ? String(r.utilisateur_id) : '',
      utilisateurNom: r.utilisateur_nom,
      action: r.action,
      details: r.details || undefined,
      adresseIp: r.adresse_ip,
      dateHeure: new Date(r.date_heure).toISOString(),
    }));
    res.json(paginatedResponse(content, page, size, countRows[0].c));
  } finally {
    conn.release();
  }
});

app.get('/api/logs/impressions', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const page = Number(req.query.page || 0);
  const size = Number(req.query.size || 50);
  const offset = page * size;
  const conn = await pool.getConnection();
  try {
    const [countRows] = await conn.query(`SELECT COUNT(*) AS c FROM impressions`);
    const [rows] = await conn.query(
      `SELECT i.*, u.username AS utilisateur_nom, d.nom_document, d.modele
       FROM impressions i
       JOIN users u ON u.id = i.utilisateur_id
       JOIN documents d ON d.id = i.document_id
       ORDER BY i.date_heure DESC LIMIT ? OFFSET ?`,
      [size, offset]
    );
    const content = rows.map((r) => ({
      id: String(r.id),
      utilisateurId: String(r.utilisateur_id),
      utilisateurNom: r.utilisateur_nom,
      documentId: String(r.document_id),
      documentNom: r.nom_document,
      modele: r.modele,
      numeroEnregistrement: r.numero_enregistrement,
      numeroImpression: r.numero_impression,
      motif: r.motif || undefined,
      commentaire: r.commentaire || undefined,
      dateHeure: new Date(r.date_heure).toISOString(),
    }));
    res.json(paginatedResponse(content, page, size, countRows[0].c));
  } finally {
    conn.release();
  }
});

app.get('/api/logs/impressions/export', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query(
      `SELECT i.id, u.username AS utilisateur, d.nom_document, d.modele, i.numero_enregistrement, i.numero_impression, i.date_heure
       FROM impressions i
       JOIN users u ON u.id = i.utilisateur_id
       JOIN documents d ON d.id = i.document_id
       ORDER BY i.date_heure DESC`
    );
    let csv = 'id;utilisateur;document;modele;numero_enregistrement;numero_impression;date_heure\n';
    for (const r of rows) {
      csv += `${r.id};${r.utilisateur};${r.nom_document};${r.modele};${r.numero_enregistrement};${r.numero_impression};${new Date(r.date_heure).toISOString()}\n`;
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="impressions.csv"');
    res.send(csv);
  } finally {
    conn.release();
  }
});

app.get('/api/utilisateurs', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const page = Number(req.query.page || 0);
  const size = Number(req.query.size || 20);
  const offset = page * size;
  const conn = await pool.getConnection();
  try {
    const [countRows] = await conn.query(`SELECT COUNT(*) AS c FROM users`);
    const [rows] = await conn.query(
      `SELECT * FROM users ORDER BY date_creation DESC LIMIT ? OFFSET ?`,
      [size, offset]
    );
    const content = rows.map((u) => ({
      id: String(u.id),
      nom: u.full_name,
      email: u.email,
      username: u.username,
      role: u.role,
      actif: !!u.actif,
      dateCreation: new Date(u.date_creation).toISOString(),
      derniereConnexion: u.derniere_connexion ? new Date(u.derniere_connexion).toISOString() : undefined,
    }));
    res.json(paginatedResponse(content, page, size, countRows[0].c));
  } finally {
    conn.release();
  }
});

app.post('/api/utilisateurs', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const { nom, email, username, role, motDePasse } = req.body || {};
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  if (!nom || !email || !username || !role || !motDePasse) return res.status(400).json({ message: 'Champs manquants' });
  const conn = await pool.getConnection();
  try {
    const hash = await bcrypt.hash(motDePasse, 10);
    await conn.query(
      `INSERT INTO users (username, password_hash, full_name, email, role, actif) VALUES (?,?,?,?,?,1)`,
      [username, hash, nom, email, role]
    );
    const [row] = await conn.query(`SELECT * FROM users WHERE username = ?`, [username]);
    const user = row[0];
    await logAction(conn, req.user.id, req.user.username, 'CREATION_UTILISATEUR', `Utilisateur ${username}`, ip);
    res.json({
      id: String(user.id),
      nom: user.full_name,
      email: user.email,
      username: user.username,
      role: user.role,
      actif: !!user.actif,
      dateCreation: new Date(user.date_creation).toISOString(),
    });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'Nom d’utilisateur déjà utilisé' });
    res.status(500).json({ message: 'Erreur serveur' });
  } finally {
    conn.release();
  }
});

app.put('/api/utilisateurs/:id', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const { nom, email, username, role } = req.body || {};
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  const conn = await pool.getConnection();
  try {
    await conn.query(
      `UPDATE users SET full_name = COALESCE(?, full_name), email = COALESCE(?, email), username = COALESCE(?, username), role = COALESCE(?, role) WHERE id = ?`,
      [nom || null, email || null, username || null, role || null, id]
    );
    const [rows] = await conn.query(`SELECT * FROM users WHERE id = ?`, [id]);
    const user = rows[0];
    await logAction(conn, req.user.id, req.user.username, 'MODIFICATION_UTILISATEUR', `Utilisateur ${user.username}`, ip);
    res.json({
      id: String(user.id),
      nom: user.full_name,
      email: user.email,
      username: user.username,
      role: user.role,
      actif: !!user.actif,
      dateCreation: new Date(user.date_creation).toISOString(),
      derniereConnexion: user.derniere_connexion ? new Date(user.derniere_connexion).toISOString() : undefined,
    });
  } finally {
    conn.release();
  }
});

app.patch('/api/utilisateurs/:id/statut', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const { actif } = req.body || {};
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  const conn = await pool.getConnection();
  try {
    await conn.query(`UPDATE users SET actif = ? WHERE id = ?`, [actif ? 1 : 0, id]);
    const [rows] = await conn.query(`SELECT username FROM users WHERE id = ?`, [id]);
    await logAction(conn, req.user.id, req.user.username, 'DESACTIVATION_UTILISATEUR', `Utilisateur ${rows[0].username} -> ${actif ? 'actif' : 'inactif'}`, ip);
    res.json({ success: true });
  } finally {
    conn.release();
  }
});

app.post('/api/utilisateurs/:id/reset-password', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const temp = Math.random().toString(36).slice(2, 8);
  const hash = await bcrypt.hash(temp, 10);
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  const conn = await pool.getConnection();
  try {
    await conn.query(`UPDATE users SET password_hash = ? WHERE id = ?`, [hash, id]);
    const [rows] = await conn.query(`SELECT username FROM users WHERE id = ?`, [id]);
    await logAction(conn, req.user.id, req.user.username, 'RESET_MOT_DE_PASSE', `Utilisateur ${rows[0].username}`, ip);
    res.json({ tempPassword: temp });
  } finally {
    conn.release();
  }
});

app.get('/api/utilisateurs/:id/historique', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const page = Number(req.query.page || 0);
  const size = Number(req.query.size || 20);
  const offset = page * size;
  const conn = await pool.getConnection();
  try {
    const [countRows] = await conn.query(`SELECT COUNT(*) AS c FROM impressions WHERE utilisateur_id = ?`, [id]);
    const [rows] = await conn.query(
      `SELECT i.*, d.nom_document, d.modele, u.username AS utilisateur_nom
       FROM impressions i JOIN documents d ON d.id = i.document_id JOIN users u ON u.id = i.utilisateur_id
       WHERE i.utilisateur_id = ? ORDER BY i.date_heure DESC LIMIT ? OFFSET ?`,
      [id, size, offset]
    );
    const content = rows.map((r) => ({
      id: String(r.id),
      utilisateurId: String(r.utilisateur_id),
      utilisateurNom: r.utilisateur_nom,
      documentId: String(r.document_id),
      documentNom: r.nom_document,
      modele: r.modele,
      numeroEnregistrement: r.numero_enregistrement,
      numeroImpression: r.numero_impression,
      motif: r.motif || undefined,
      commentaire: r.commentaire || undefined,
      dateHeure: new Date(r.date_heure).toISOString(),
    }));
    res.json(paginatedResponse(content, page, size, countRows[0].c));
  } finally {
    conn.release();
  }
});

// Historique personnel (utilisateur connecté)
app.get('/api/me/historique', authMiddleware, async (req, res) => {
  const page = Number(req.query.page || 0);
  const size = Number(req.query.size || 20);
  const offset = page * size;
  const search = String(req.query.search || '').trim();
  const dateDebut = req.query.dateDebut ? new Date(String(req.query.dateDebut)) : null;
  const dateFin = req.query.dateFin ? new Date(String(req.query.dateFin)) : null;
  const conn = await pool.getConnection();
  try {
    const params = [req.user.id];
    let where = `WHERE i.utilisateur_id = ?`;
    if (search) {
      where += ` AND (d.nom_document LIKE ? OR d.modele LIKE ? OR i.numero_enregistrement LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (dateDebut) {
      where += ` AND i.date_heure >= ?`;
      params.push(dateDebut);
    }
    if (dateFin) {
      where += ` AND i.date_heure <= ?`;
      params.push(dateFin);
    }
    const [countRows] = await conn.query(
      `SELECT COUNT(*) AS c 
       FROM impressions i 
       JOIN documents d ON d.id = i.document_id 
       ${where}`,
      params
    );
    const [rows] = await conn.query(
      `SELECT i.*, d.nom_document, d.modele
       FROM impressions i
       JOIN documents d ON d.id = i.document_id
       ${where}
       ORDER BY i.date_heure DESC
       LIMIT ? OFFSET ?`,
      [...params, size, offset]
    );
    const content = rows.map((r) => ({
      id: String(r.id),
      utilisateurId: String(r.utilisateur_id),
      utilisateurNom: req.user.username,
      documentId: String(r.document_id),
      documentNom: r.nom_document,
      modele: r.modele,
      numeroEnregistrement: r.numero_enregistrement,
      numeroImpression: r.numero_impression,
      motif: r.motif || undefined,
      commentaire: r.commentaire || undefined,
      dateHeure: new Date(r.date_heure).toISOString(),
    }));
    res.json(paginatedResponse(content, page, size, countRows[0].c));
  } finally {
    conn.release();
  }
});

app.get('/api/me/historique/metrics', authMiddleware, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query(
      `SELECT 
         COUNT(*) AS total,
         SUM(CASE WHEN numero_impression > 1 THEN 1 ELSE 0 END) AS reprints,
         MAX(date_heure) AS last_print
       FROM impressions
       WHERE utilisateur_id = ?`,
      [req.user.id]
    );
    const m = rows[0];
    res.json({
      totalImpressions: Number(m.total || 0),
      totalReimpressions: Number(m.reprints || 0),
      lastPrintAt: m.last_print ? new Date(m.last_print).toISOString() : null,
    });
  } finally {
    conn.release();
  }
});

app.get('/api/connexions', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const page = Number(req.query.page || 0);
  const size = Number(req.query.size || 50);
  const offset = page * size;
  const conn = await pool.getConnection();
  try {
    const [countRows] = await conn.query(`SELECT COUNT(*) AS c FROM connexion_logs`);
    const [rows] = await conn.query(
      `SELECT * FROM connexion_logs ORDER BY date_heure DESC LIMIT ? OFFSET ?`,
      [size, offset]
    );
    const content = rows.map((r) => ({
      id: String(r.id),
      utilisateurId: r.utilisateur_id ? String(r.utilisateur_id) : undefined,
      utilisateurNom: r.utilisateur_nom,
      adresseIp: r.adresse_ip,
      dateHeure: new Date(r.date_heure).toISOString(),
      succes: !!r.succes,
      motifEchec: r.motif_echec || undefined,
    }));
    res.json(paginatedResponse(content, page, size, countRows[0].c));
  } finally {
    conn.release();
  }
});

initSchema()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}/api`);
    });
  })
  .catch((err) => {
    console.error('Schema init failed', err);
    process.exit(1);
  });
