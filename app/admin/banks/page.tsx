import { requireChatGPTUser } from '../../chatgpt-auth';
import ProductBreadcrumb from '../../componnent/ProductBreadcrumb';
import { canAccessSection } from "../../lib/admin-access";
import { listBanksAdmin } from '../../lib/directories';
import BankManager from './bank-manager';
export const dynamic = 'force-dynamic';

const breadcrumbs = [
  { label: 'Dashboard', href: '/admin' },
  { label: 'Kosher Banks', href: '/admin/banks' },
];

export default async function Page() {
  const user = await requireChatGPTUser('/admin/banks');
  const { env } = await import('cloudflare:workers');
  if (!(await canAccessSection(env.DB, user.email, 'banks')))
    return (
      <main className="adminPage">
        <div className="adminShell">
          <h1>Not authorized</h1>
        </div>
      </main>
    );
  const banks = await listBanksAdmin(env.DB);
  return (
    <main className="adminPage">
      <div className="adminShell">
        <ProductBreadcrumb breadcrumbs={breadcrumbs} backbtn={true} />
        <div className="adminHeading">
          <div>
            <h1>Bank Manager</h1>
            <p>
              Manage bank listings, protected full reports, and access codes.
            </p>
          </div>
          <a href="/bank-directory">View public directory →</a>
        </div>
        <BankManager initialBanks={banks} />
      </div>
    </main>
  );
}
