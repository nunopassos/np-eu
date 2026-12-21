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
  regulatory: {
    creditCategory: CreditCategory;
    bdpRegistrationNumber: string;
    bdpVerificationUrl: string;
    lenderPanel: string[];
    feeScheduleNote: string;
    professionalIndemnityInsurer: string;
    professionalIndemnityPolicy: string;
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
    tagline: 'Cross-Border Execution for Portugal & EU Relocation, Financing & Real Estate',
    primaryHub: 'Portugal',
    scope: 'Portugal & European Union',
    locale: 'en',
  },
  dataSnapshotDate: '2026-12-21',
  contact: {
    email: 'contact@nunopassos.eu',
    bookingUrl: '',
    whatsappUrl: '',
    linkedinUrl: '',
    formEndpoint: '',
    responseWindow: 'Within 1–2 business days (Lisbon / CET business hours)',
    jurisdictionBase: 'Portugal (Primary Hub) · EU Cross-Border Desk',
  },
  regulatory: {
    creditCategory: null,
    bdpRegistrationNumber: '',
    bdpVerificationUrl: 'https://www.bportugal.pt/intermediarios-credito',
    lenderPanel: [],
    feeScheduleNote: '',
    professionalIndemnityInsurer: '',
    professionalIndemnityPolicy: '',
    amiLicense: '',
    impicVerificationUrl: 'https://www.impic.pt',
    ralEntity: '',
    ralUrl: '',
    livroReclamacoesUrl: 'https://www.livroreclamacoes.pt/Inicio/',
  },
  navLinks: [
    { label: 'Pulse', href: '/pulse/' },
    { label: 'Framework', href: '/framework/' },
    { label: 'Planner', href: '/planner/' },
    { label: 'Briefings', href: '/briefings/' },
    { label: 'About', href: '/about/' },
    { label: 'Contact', href: '/contact/' },
  ],
};
