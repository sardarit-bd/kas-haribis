import Link from 'next/link';
import NavigationMenu from './navigation-menu';
import SponsorBanner from './sponsor-banner';

export function SiteHeader({
  stickySponsor = true,
}: {
  stickySponsor?: boolean;
} = {}) {
  const headerContent = (
    <header
      className={`h-[80px] md:h-[92px] w-full flex items-center justify-between bg-white ${
        stickySponsor ? '' : 'sticky top-0'
      } z-50 shadow-[0_4px_24px_#12263a12]`}
    >
      <div className="container max-w-[1440px] mx-auto px-4 sm:px-8 flex items-center justify-between relative w-full">
        <Link className="flex items-center gap-3 shrink-0" href="/">
          <img
            src={'/logos/logo.png'}
            alt="logo"
            className="w-[200px] md:w-[220px] h-auto object-contain"
          />
        </Link>
        <NavigationMenu />
      </div>
    </header>
  );

  if (stickySponsor) {
    return (
      <div className="sticky top-0 z-50 w-full">
        <SponsorBanner />
        {headerContent}
      </div>
    );
  }

  return (
    <>
      <SponsorBanner />
      {headerContent}
    </>
  );
}

export function SiteFooter({
  showHeterNotice = false,
}: {
  showHeterNotice?: boolean;
}) {
  return (
    <footer className="bg-white text-[#172431] pt-20 pb-[35px] relative block">
      <div className="container px-0 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.8fr_repeat(4,1fr)] gap-[36px] mb-[45px]">
          <div className="flex flex-col gap-[14px]">
            <div
            className="inline-block w-fit">
              <img src={'/affiliate.png'} alt="Kav Haribis Logo" className="w-[240px] sm:w-[300px] h-auto block" />
            </div>
            <p className="font-bold text-[#102a43] text-[15px] tracking-tight mt-1 hidden">Torah guidance for responsible commerce.</p>
            <p className="text-lg font-meduim text-gray-600  max-w-[320px]">
              Promoting awareness and observance of Hilchos Ribbis in modern business and everyday financial transactions.
            </p>
          </div>

          <div>
            <h4 className="text-gray-800 text-[20px] font-meduim capitalize mb-[18px] flex items-center gap-2">Directories</h4>
            <ul className="list-none p-0 m-0 flex flex-col gap-[12px] text-gray-700">
              <li>
                <Link href="/bank-directory" className="hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Kosher Banks List
                </Link>
              </li>
              <li>
                <Link href="/businesses-with-a-heter-iska" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Businesses with Heter Iska
                </Link>
              </li>
              <li>
                <Link href="/kosher-loan-service" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Kosher Loan Services
                </Link>
              </li>
              <li>
                <Link href="/kosher-investment-opportunities" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Investment Opportunities
                </Link>
              </li>
              <li>
                <Link href="/savings" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Kosher Savings
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-gray-800 text-[20px] font-meduim capitalize mb-[18px] flex items-center gap-2">Learning &amp; Resources</h4>
            <ul className="list-none p-0 m-0 flex flex-col gap-[12px] text-gray-700">
              <li>
                <Link href="/educational-center" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Educational Center
                </Link>
              </li>
              <li>
                <Link href="/audio" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Audio &amp; Shiurim
                </Link>
              </li>
              <li>
                <Link href="/articles" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Articles &amp; Guides
                </Link>
              </li>
              <li>
                <Link href="/questions" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Common Questions
                </Link>
              </li>
              <li>
                <Link href="/seforim" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Seforim Store
                </Link>
              </li>
              <li>
                <Link href="/reading-circle" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Reading Circle
                </Link>
              </li>
              <li>
                <Link href="/membership" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Kav Haribis Membership
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-gray-800 text-[20px] font-meduim capitalize mb-[18px] flex items-center gap-2">Services &amp; Programs</h4>
            <ul className="list-none p-0 m-0 flex flex-col gap-[12px] text-gray-700">
              <li>
                <Link href="/bank-ownership-research" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Bank Ownership Research
                </Link>
              </li>
              <li>
                <Link href="/heter-iska" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Heter Iska Advisory
                </Link>
              </li>
              <li>
                <Link href="/bais-horaah" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Bais Horaah
                </Link>
              </li>
              <li>
                <Link href="/genealogy-services" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Genealogy Services
                </Link>
              </li>
              <li>
                <Link href="/programs" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Community Programs
                </Link>
              </li>
              <li>
                <Link href="/kosher-investment-certification" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Investment Certification
                </Link>
              </li>
              <li>
                <Link href="/ribis-alerts" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Ribbis Alerts
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-gray-800 text-[20px] font-meduim capitalize mb-[18px] flex items-center gap-2">Quick Links</h4>
            <ul className="list-none p-0 m-0 flex flex-col gap-[12px] text-gray-700">
              <li>
                <Link href="/" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Home Page
                </Link>
              </li>
              <li>
                <Link href="/about-us" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  About Kav Haribis
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/donate" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Donate &amp; Support
                </Link>
              </li>
              <li>
                <Link href="/membership/sign-in" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                  Member Sign In
                </Link>
              </li>
              <li>
                <Link href="/legal-disclaimer" className="text-[#475569] hover:text-[#102a43] text-base transition-all hover:translate-x-1 inline-flex items-center gap-1.5">
                 Legal Disclaimer
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-[25px] border-t border-gray-200/70 flex flex-col sm:flex-row items-center justify-center text-base text-gray-700 gap-4">
          <p>© {new Date().getFullYear()} Kav Haribis — קו הריבית. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

export function InteriorPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="bg-slate-50/50">
      <section className="bg-[#102a43] text-white py-12 md:py-16 text-center">
        <div className="container max-w-[1440px] mx-auto px-4 sm:px-8 max-w-4xl">
          <p className="text-[#c69b46] font-bold text-xs tracking-widest uppercase mb-2 hidden">{eyebrow}</p>
          <h1 className="text-3xl md:text-5xl font-serif font-medium text-white mb-3">{title}</h1>
          <p className="text-slate-300 text-base sm:text-lg leading-relaxed font-normal max-w-2xl mx-auto">{intro}</p>
        </div>
      </section>
      {children}
    </main>
  );
}