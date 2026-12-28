import { headers } from 'next/headers';
import { requireChatGPTUser } from '../../chatgpt-auth';
import ProductBreadcrumb from '../../componnent/ProductBreadcrumb';
import { isOwnerEmail } from '../../lib/admin-access';
import { ensureBankPremium } from '../../lib/bank-premium';
import PremiumMemberManager from '../banks/premium-member-manager';

export const dynamic = 'force-dynamic';

const breadcrumbs = [
  { label: 'Dashboard', href: '/admin' },
  { label: 'Premium Membership', href: '/admin/premium-membership' },
];

export default async function Page() {
  const user = await requireChatGPTUser('/admin/premium-membership'),
    requestHeaders = await headers(),
    staffEmail = requestHeaders.get('x-kh-staff-email') || '';
  const isOwner =
    isOwnerEmail(user.email) && (!staffEmail || isOwnerEmail(staffEmail));
  if (!isOwner)
    return (
      <main className="adminPage">
        <div className="adminShell">
          <h1>Not authorized</h1>
        </div>
      </main>
    );
  const { env } = await import('cloudflare:workers');
  await ensureBankPremium(env.DB);
  const premiumMembers = (
    await env.DB.prepare(
      'SELECT id,email,name,active,access_type,expires_at,notes,created_at,updated_at,last_login_at,login_count FROM bank_premium_members ORDER BY active DESC,name COLLATE NOCASE,email COLLATE NOCASE',
    ).all()
  ).results;
  return (
    <main className="adminPage">
      <div className="adminShell">
        <ProductBreadcrumb breadcrumbs={breadcrumbs} backbtn={true} />
        <div className="adminHeading">
          <div>
            <h1>Premium Membership</h1>
            <p>
              Manage individual premium member accounts that can access
              protected bank reports.
            </p>
          </div>
          <a href="/bank-directory">View public directory →</a>
        </div>
        <PremiumMemberManager initialMembers={premiumMembers as any} />
      </div>
    </main>
  );
}
