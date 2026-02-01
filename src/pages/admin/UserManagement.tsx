import { useEffect, useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TraceNotice } from '@/components/common/TraceNotice';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmationModal } from '@/components/common/ConfirmationModal';
import { Search, Users, MoreVertical, UserCheck, UserX, Key, Plus, Mail, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import { utilisateursApi } from '@/services/api';
import type { Utilisateur } from '@/types/api';

interface User {
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: 'ADMIN' | 'UTILISATEUR';
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
}

const mapApiToUser = (u: Utilisateur): User => ({
  id: u.id,
  username: u.username,
  fullName: u.nom,
  email: u.email,
  role: u.role,
  isActive: u.actif,
  lastLogin: u.derniereConnexion,
  createdAt: u.dateCreation,
});

interface ConfirmAction {
  type: 'activate' | 'deactivate' | 'resetPassword';
  user: User;
}

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Create user modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newUser, setNewUser] = useState({
    nom: '',
    email: '',
    username: '',
    role: 'UTILISATEUR' as 'ADMIN' | 'UTILISATEUR',
    motDePasse: '',
  });
  const [isCreating, setIsCreating] = useState(false);

  const formatDate = (dateString?: string) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await utilisateursApi.list(0, 100);
        setUsers(res.content.map(mapApiToUser));
      } catch (e: any) {
        toast.error('Chargement échoué', { description: e.message || 'Impossible de charger les utilisateurs' });
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const handleAction = (type: 'activate' | 'deactivate' | 'resetPassword', user: User) => {
    setConfirmAction({ type, user });
  };

  const executeAction = async () => {
    if (!confirmAction) return;

    setIsProcessing(true);

    try {
      if (confirmAction.type === 'activate' || confirmAction.type === 'deactivate') {
        const actif = confirmAction.type === 'activate';
        const res = await utilisateursApi.toggleActive(confirmAction.user.id, actif);
        if (!res.success) {
          toast.error('Erreur', { description: res.error || 'Impossible de changer le statut' });
        } else {
          setUsers(prev => prev.map(u => 
            u.id === confirmAction.user.id 
              ? { ...u, isActive: actif }
              : u
          ));
          toast.success(
            actif ? 'Compte activé' : 'Compte désactivé',
            { description: `Le compte de ${confirmAction.user.fullName} a été ${actif ? 'activé' : 'désactivé'}.` }
          );
        }
      } else {
        const res = await utilisateursApi.resetPassword(confirmAction.user.id);
        if (!res.success) {
          toast.error('Erreur', { description: res.error || 'Échec de la réinitialisation' });
        } else {
          const temp = res.data?.tempPassword ? ` Nouveau mot de passe: ${res.data.tempPassword}` : '';
          toast.success('Mot de passe réinitialisé', {
            description: `Un nouveau mot de passe a été généré.${temp}`,
          });
        }
      }
    } catch (e: any) {
      toast.error('Erreur réseau', { description: e.message || 'Une erreur est survenue' });
    } finally {
      setIsProcessing(false);
      setConfirmAction(null);
    }
  };

  const handleCreateUser = async () => {
    if (!newUser.nom || !newUser.email || !newUser.username || !newUser.motDePasse) {
      toast.error('Champs requis', { description: 'Veuillez remplir tous les champs obligatoires.' });
      return;
    }
    
    setIsCreating(true);
    try {
      const res = await utilisateursApi.create({
        nom: newUser.nom,
        email: newUser.email,
        username: newUser.username,
        role: newUser.role,
        motDePasse: newUser.motDePasse,
        actif: true,
      } as any);
      if (!res.success || !res.data) {
        toast.error('Création échouée', { description: res.error || 'Impossible de créer l’utilisateur' });
      } else {
        const createdUser = mapApiToUser(res.data);
        setUsers(prev => [createdUser, ...prev]);
        setShowCreateModal(false);
        setNewUser({ nom: '', email: '', username: '', role: 'UTILISATEUR', motDePasse: '' });
        toast.success('Utilisateur créé', {
          description: `Le compte de ${createdUser.fullName} a été créé avec succès.`,
        });
      }
    } catch (e: any) {
      toast.error('Erreur réseau', { description: e.message || 'Une erreur est survenue' });
    } finally {
      setIsCreating(false);
    }
  };

  const getConfirmationDetails = () => {
    if (!confirmAction) return { title: '', description: '', variant: 'default' as const };

    switch (confirmAction.type) {
      case 'activate':
        return {
          title: 'Activer le compte',
          description: `Voulez-vous activer le compte de ${confirmAction.user.fullName} ? L'utilisateur pourra à nouveau se connecter au système.`,
          variant: 'success' as const,
        };
      case 'deactivate':
        return {
          title: 'Désactiver le compte',
          description: `Voulez-vous désactiver le compte de ${confirmAction.user.fullName} ? L'utilisateur ne pourra plus se connecter au système.`,
          variant: 'warning' as const,
        };
      case 'resetPassword':
        return {
          title: 'Réinitialiser le mot de passe',
          description: `Voulez-vous réinitialiser le mot de passe de ${confirmAction.user.fullName} ? Un nouveau mot de passe temporaire sera envoyé à ${confirmAction.user.email}.`,
          variant: 'default' as const,
        };
    }
  };

  const canCreate = newUser.nom && newUser.email && newUser.username && newUser.motDePasse;

  return (
    <MainLayout>
      <PageHeader 
        title="Gestion des utilisateurs"
        description="Gérer les comptes utilisateurs du système"
        showBack
        backTo="/dashboard"
        actions={
          <Button onClick={() => setShowCreateModal(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Nouvel utilisateur
          </Button>
        }
      />

      <div className="space-y-6">
        <TraceNotice 
          type="security"
          message="La suppression des comptes est interdite. Les comptes peuvent uniquement être désactivés. Toute action est journalisée."
        />

        {/* Barre de recherche et filtres */}
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Rechercher un utilisateur..."
                  className="pl-9"
                />
              </div>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Rôle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les rôles</SelectItem>
                  <SelectItem value="ADMIN">Administrateur</SelectItem>
                  <SelectItem value="UTILISATEUR">Utilisateur</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="w-4 h-4" />
                {isLoading ? 'Chargement…' : `${filteredUsers.length} utilisateur(s)`}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tableau des utilisateurs */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4" />
              Liste des utilisateurs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Utilisateur</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Identifiant</TableHead>
                    <TableHead>Rôle</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Dernière connexion</TableHead>
                    <TableHead>Créé le</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map(user => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.fullName}</TableCell>
                      <TableCell className="text-muted-foreground">{user.email}</TableCell>
                      <TableCell className="font-mono text-sm">{user.username}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          user.role === 'ADMIN' 
                            ? 'bg-primary/10 text-primary' 
                            : 'bg-secondary text-secondary-foreground'
                        }`}>
                          {user.role === 'ADMIN' ? 'Administrateur' : 'Utilisateur'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <StatusBadge 
                          status={user.isActive ? 'active' : 'inactive'}
                          label={user.isActive ? 'Actif' : 'Inactif'}
                        />
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(user.lastLogin)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(user.createdAt)}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {user.isActive ? (
                              <DropdownMenuItem 
                                onClick={() => handleAction('deactivate', user)}
                                className="text-warning"
                              >
                                <UserX className="w-4 h-4 mr-2" />
                                Désactiver le compte
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem 
                                onClick={() => handleAction('activate', user)}
                                className="text-success"
                              >
                                <UserCheck className="w-4 h-4 mr-2" />
                                Activer le compte
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => handleAction('resetPassword', user)}>
                              <Key className="w-4 h-4 mr-2" />
                              Réinitialiser le mot de passe
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Modal de création d'utilisateur */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary" />
              Créer un nouvel utilisateur
            </DialogTitle>
            <DialogDescription>
              Remplissez les informations pour créer un nouveau compte utilisateur.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="form-field">
              <Label className="form-label form-label-required">
                Nom complet
              </Label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  value={newUser.nom}
                  onChange={(e) => setNewUser(prev => ({ ...prev, nom: e.target.value }))}
                  placeholder="Ex: Jean Dupont"
                  className="pl-9"
                />
              </div>
            </div>

            <div className="form-field">
              <Label className="form-label form-label-required">
                Email
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="Ex: j.dupont@amm.ma"
                  className="pl-9"
                />
              </div>
            </div>

            <div className="form-field">
              <Label className="form-label form-label-required">
                Identifiant de connexion
              </Label>
              <Input
                value={newUser.username}
                onChange={(e) => setNewUser(prev => ({ ...prev, username: e.target.value.toLowerCase() }))}
                placeholder="Ex: jdupont"
              />
            </div>

            <div className="form-field">
              <Label className="form-label form-label-required">
                Mot de passe initial
              </Label>
              <Input
                type="password"
                value={newUser.motDePasse}
                onChange={(e) => setNewUser(prev => ({ ...prev, motDePasse: e.target.value }))}
                placeholder="Mot de passe temporaire"
              />
            </div>

            <div className="form-field">
              <Label className="form-label form-label-required">
                Rôle
              </Label>
              <Select 
                value={newUser.role} 
                onValueChange={(value: 'ADMIN' | 'UTILISATEUR') => setNewUser(prev => ({ ...prev, role: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UTILISATEUR">Utilisateur</SelectItem>
                  <SelectItem value="ADMIN">Administrateur</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <TraceNotice 
              type="info"
              message="La création de ce compte sera enregistrée dans le journal d'audit."
            />
          </div>

          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => setShowCreateModal(false)}
              disabled={isCreating}
            >
              Annuler
            </Button>
            <Button
              onClick={handleCreateUser}
              disabled={!canCreate || isCreating}
              className="gap-2"
            >
              {isCreating ? (
                <>
                  <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Création...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Créer l'utilisateur
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {confirmAction && (
        <ConfirmationModal
          open={!!confirmAction}
          onOpenChange={() => setConfirmAction(null)}
          title={getConfirmationDetails().title}
          description={getConfirmationDetails().description}
          confirmLabel="Confirmer"
          onConfirm={executeAction}
          variant={getConfirmationDetails().variant}
          isLoading={isProcessing}
        />
      )}
    </MainLayout>
  );
}
