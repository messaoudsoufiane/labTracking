import { MainLayout } from '@/components/layout/MainLayout';
import { UserSessionHeader } from '@/components/user/UserSessionHeader';
import { DocumentPrintZone } from '@/components/user/DocumentPrintZone';
import { SecondaryActionsZone } from '@/components/user/SecondaryActionsZone';

export default function UserWorkspace() {
  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Zone 1: En-tête d'information utilisateur */}
        <UserSessionHeader />

        {/* Zone 2: Zone principale d'impression */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <DocumentPrintZone />
          </div>

          {/* Zone 3: Actions secondaires */}
          <div>
            <SecondaryActionsZone />
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
