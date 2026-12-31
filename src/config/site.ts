export type ComplianceMode = 'pre-registration' | 'registered';
export type CreditCategory = 'ICV' | 'ICNV' | null;

export interface NavLink {
  label: string;
  href: string;
}

export interface SiteConfig {
  mode: ComplianceMode;
  brand: {
    name: string;
    domain: string;
    siteUrl: string;
    tagline: string;
    primaryHub: string;
    scope: string;
    locale: 'en';
  };
  dataSnapshotDate: string;
  contact: {
    email: string;
    bookingUrl: string;
    whatsappUrl: string;
    linkedinUrl: string;
    formEndpoint: string;
    responseWindow: string;
    jurisdictionBase: string;
  };
  verification: {
    google: string;
    bing: string;
  };
  regulatory: {
    creditCategory: CreditCategory;
    bdpRegistrationNumber: string;
    bdpVerificationUrl: string;
    exclusivityRegime: string;
    authorizedServices: string[];
    lenderPanel: string[];
    remunerationNote: string;
    feeScheduleNote: string;
    professionalIndemnityInsurer: string;
    professionalIndemnityPolicy: string;
    professionalIndemnityScope: string;
    amiLicense: string;
    impicVerificationUrl: string;
    ralEntity: string;
    ralUrl: string;
    livroReclamacoesUrl: string;
  };
  navLinks: NavLink[];
}

export const siteConfig: SiteConfig = {
  mode: 'pre-registration',
  brand: {
    name: 'Nuno Passos',
    domain: 'nunopassos.eu',
    siteUrl: 'https://nunopassos.eu',
    tagline: 'Cross-Border Reference for Portugal & EU Relocation, Property & Credit Preparation',
    primaryHub: 'Portugal',
    scope: 'Portugal & European Union',
    locale: 'en',
  },
  dataSnapshotDate: '2026-12-25',
  contact: {
    email: 'contact@nunopassos.eu',
    bookingUrl: '',
    whatsappUrl: '',
    linkedinUrl: '',
    formEndpoint: '',
    responseWindow: 'Within 1–2 business days (Lisbon / WET–WEST business hours)',
    jurisdictionBase: 'Portugal (Primary Hub) · EU Cross-Border Reference',
  },
  verification: {
    // Zero-script ownership verification tokens (optional — DNS TXT on Namecheap also works without meta tags)
    google: '',
    bing: '',
  },
  regulatory: {
    // Target registered profile: non-exclusive multi-bank ICV (DL 81-C/2017 Art. 53.º–54.º:
    // remunerated solely by contracted lenders, €0 fee to borrowers, never marketed as "independent").
    // Real estate brokerage (Lei 15/2013 / AMI) is handled via independent IMPIC-licensed partner agencies.
    creditCategory: null,
    bdpRegistrationNumber: '',
    bdpVerificationUrl: 'https://www.bportugal.pt/intermediarios-credito',
    exclusivityRegime: '',
    authorizedServices: [],
    lenderPanel: [],
    remunerationNote: '',
    feeScheduleNote: '',
    professionalIndemnityInsurer: '',
    professionalIndemnityPolicy: '',
    professionalIndemnityScope: '',
    amiLicense: '',
    impicVerificationUrl: 'https://www.impic.pt',
    ralEntity: '',
    ralUrl: '',
    livroReclamacoesUrl: 'https://www.livroreclamacoes.pt/Inicio/',
  },
  navLinks: [
    { label: 'Live Rules', href: '/pulse/' },
    { label: 'Playbook', href: '/framework/' },
    { label: 'Planner', href: '/planner/' },
    { label: 'Briefings', href: '/briefings/' },
    { label: 'About', href: '/about/' },
    { label: 'Contact', href: '/contact/' },
  ],
};
