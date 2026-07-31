export type AuthLang = "en" | "es" | "fr" | "sw";

export const DEFAULT_AUTH_LANG: AuthLang = "en";

export const SUPPORTED_AUTH_LANGS: Array<{
  code: AuthLang;
  label: string;
  flag: string;
}> = [
  { code: "en", label: "English", flag: "🇺🇸" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "sw", label: "Swahili", flag: "🇰🇪" },
];

export interface AuthCopy {
  welcomeBack: string;
  welcomeBackSubtitle: string;
  createAccount: string;
  createAccountSubtitle: string;
  signInHeading: string;
  signInInstruction: string;
  registerHeading: string;
  registerSubtitle: string;
  newHereTitle: string;
  newHereLink: string;
  orContinueWithEmail: string;
  orRegisterWithEmail: string;
  emailAddressLabel: string;
  passwordLabel: string;
  forgotPassword: string;
  signInButton: string;
  noAccountText: string;
  signUpLink: string;
  backToLogin: string;
  googleButton: string;
  microsoftButton: string;
  appleButton: string;
  firstNameLabel: string;
  lastNameLabel: string;
  companyNameLabel: string;
  sectorLabel: string;
  selectSectorPlaceholder: string;
  countryLabel: string;
  workEmailLabel: string;
  phoneLabel: string;
  confirmPasswordLabel: string;
  termsAgreementPrefix: string;
  termsAgreementLink: string;
  termsAgreementSuffix: string;
  signUpButton: string;
  alreadyAccountText: string;
  signInLinkText: string;
}

export function getAuthLangFromCookie(cookieHeader: string | null | undefined): AuthLang {
  const match = cookieHeader?.match(/lang=([^;]+)/);
  const code = match?.[1];
  return SUPPORTED_AUTH_LANGS.some((lang) => lang.code === code)
    ? (code as AuthLang)
    : DEFAULT_AUTH_LANG;
}

export const AUTH_COPY: Record<AuthLang, AuthCopy> = {
  en: {
    welcomeBack: "Welcome Back",
    welcomeBackSubtitle:
      "Access your protocol intelligence dashboard and securely manage agreements.",
    createAccount: "Create Your Account",
    createAccountSubtitle:
      "Join MOU-Guru today. Set up your organization's secure workspace for managing agreements.",
    signInHeading: "Sign In",
    signInInstruction: "Please enter your details",
    registerHeading: "Register",
    registerSubtitle:
      "Get started with intelligent agreement workflows for your team.",
    newHereTitle: "New here?",
    newHereLink: "Feel free to register →",
    orContinueWithEmail: "or continue with email",
    orRegisterWithEmail: "or register with email",
    emailAddressLabel: "Email Address",
    passwordLabel: "Password",
    forgotPassword: "Forgot Password?",
    signInButton: "Sign In",
    noAccountText: "Don't have an account?",
    signUpLink: "Sign up",
    backToLogin: "Back to Login",
    googleButton: "Continue with Google",
    microsoftButton: "Continue with Microsoft",
    appleButton: "Continue with Apple",
    firstNameLabel: "First Name",
    lastNameLabel: "Last Name",
    companyNameLabel: "Company Name",
    sectorLabel: "Sector",
    selectSectorPlaceholder: "Select Sector",
    countryLabel: "Country",
    workEmailLabel: "Work Email",
    phoneLabel: "Phone",
    confirmPasswordLabel: "Confirm Password",
    termsAgreementPrefix: "I agree to the ",
    termsAgreementLink: "Terms and Conditions",
    termsAgreementSuffix:
      " and Privacy Policy of MOU-Guru.",
    signUpButton: "Sign Up",
    alreadyAccountText: "Already have an account?",
    signInLinkText: "Sign in",
  },
  es: {
    welcomeBack: "Bienvenido de nuevo",
    welcomeBackSubtitle:
      "Accede a tu panel de inteligencia de protocolos y gestiona acuerdos de forma segura.",
    createAccount: "Crea tu cuenta",
    createAccountSubtitle:
      "Únete a MOU-Guru hoy. Configura el espacio de trabajo seguro de tu organización para gestionar acuerdos.",
    signInHeading: "Iniciar sesión",
    signInInstruction: "Introduce tus datos",
    registerHeading: "Registrar",
    registerSubtitle:
      "Empieza con flujos de trabajo inteligentes de acuerdos para tu equipo.",
    newHereTitle: "¿Nuevo por aquí?",
    newHereLink: "Regístrate →",
    orContinueWithEmail: "o continúa con correo electrónico",
    orRegisterWithEmail: "o regístrate con correo electrónico",
    emailAddressLabel: "Correo electrónico",
    passwordLabel: "Contraseña",
    forgotPassword: "¿Olvidaste tu contraseña?",
    signInButton: "Iniciar sesión",
    noAccountText: "¿No tienes cuenta?",
    signUpLink: "Regístrate",
    backToLogin: "Volver al inicio",
    googleButton: "Continuar con Google",
    microsoftButton: "Continuar con Microsoft",
    appleButton: "Continuar con Apple",
    firstNameLabel: "Nombre",
    lastNameLabel: "Apellido",
    companyNameLabel: "Nombre de la empresa",
    sectorLabel: "Sector",
    selectSectorPlaceholder: "Selecciona sector",
    countryLabel: "País",
    workEmailLabel: "Correo de trabajo",
    phoneLabel: "Teléfono",
    confirmPasswordLabel: "Confirmar contraseña",
    termsAgreementPrefix: "Acepto los ",
    termsAgreementLink: "Términos y Condiciones",
    termsAgreementSuffix: " y la Política de Privacidad de MOU-Guru.",
    signUpButton: "Crear cuenta",
    alreadyAccountText: "¿Ya tienes cuenta?",
    signInLinkText: "Inicia sesión",
  },
  fr: {
    welcomeBack: "Bon retour",
    welcomeBackSubtitle:
      "Accédez à votre tableau de bord d'intelligence de protocoles et gérez vos accords en toute sécurité.",
    createAccount: "Créez votre compte",
    createAccountSubtitle:
      "Rejoignez MOU-Guru aujourd'hui. Configurez l'espace de travail sécurisé de votre organisation pour gérer les accords.",
    signInHeading: "Connexion",
    signInInstruction: "Veuillez saisir vos informations",
    registerHeading: "Inscription",
    registerSubtitle:
      "Commencez avec des flux de travail d'accords intelligents pour votre équipe.",
    newHereTitle: "Nouveau ici ?",
    newHereLink: "Inscrivez-vous →",
    orContinueWithEmail: "ou continuez avec votre email",
    orRegisterWithEmail: "ou inscrivez-vous avec votre email",
    emailAddressLabel: "Adresse e-mail",
    passwordLabel: "Mot de passe",
    forgotPassword: "Mot de passe oublié ?",
    signInButton: "Se connecter",
    noAccountText: "Vous n'avez pas de compte ?",
    signUpLink: "Inscrivez-vous",
    backToLogin: "Retour à la connexion",
    googleButton: "Continuer avec Google",
    microsoftButton: "Continuer avec Microsoft",
    appleButton: "Continuer avec Apple",
    firstNameLabel: "Prénom",
    lastNameLabel: "Nom",
    companyNameLabel: "Nom de l'entreprise",
    sectorLabel: "Secteur",
    selectSectorPlaceholder: "Sélectionnez un secteur",
    countryLabel: "Pays",
    workEmailLabel: "E-mail professionnel",
    phoneLabel: "Téléphone",
    confirmPasswordLabel: "Confirmez le mot de passe",
    termsAgreementPrefix: "J'accepte les ",
    termsAgreementLink: "Conditions Générales",
    termsAgreementSuffix: " et la Politique de Confidentialité de MOU-Guru.",
    signUpButton: "Créer un compte",
    alreadyAccountText: "Vous avez déjà un compte ?",
    signInLinkText: "Connectez-vous",
  },
  sw: {
    welcomeBack: "Karibu tena",
    welcomeBackSubtitle:
      "Pata dashibodi yako ya ufahamu wa itifaki na usimamishe makubaliano kwa usalama.",
    createAccount: "Unda Akaunti Yako",
    createAccountSubtitle:
      "Jiunge na MOU-Guru leo. Weka mazingira salama ya kazi ya shirika lako kusimamia makubaliano.",
    signInHeading: "Ingia",
    signInInstruction: "Tafadhali ingiza maelezo yako",
    registerHeading: "Sajili",
    registerSubtitle:
      "Anza na michakato ya makubaliano yenye uelewa kwa timu yako.",
    newHereTitle: "Mpya hapa?",
    newHereLink: "Jisajili →",
    orContinueWithEmail: "au endelea kwa barua pepe",
    orRegisterWithEmail: "au jisajili kwa barua pepe",
    emailAddressLabel: "Anwani ya Barua Pepe",
    passwordLabel: "Nenosiri",
    forgotPassword: "Umesahau nenosiri?",
    signInButton: "Ingia",
    noAccountText: "Bado huna akaunti?",
    signUpLink: "Jisajili",
    backToLogin: "Rudi kwenye kuingia",
    googleButton: "Endelea na Google",
    microsoftButton: "Endelea na Microsoft",
    appleButton: "Endelea na Apple",
    firstNameLabel: "Jina la Kwanza",
    lastNameLabel: "Jina la Mwisho",
    companyNameLabel: "Jina la Kampuni",
    sectorLabel: "Sekta",
    selectSectorPlaceholder: "Chagua Sekta",
    countryLabel: "Nchi",
    workEmailLabel: "Barua Pepe ya Kazi",
    phoneLabel: "Simu",
    confirmPasswordLabel: "Thibitisha Nenosiri",
    termsAgreementPrefix: "Nakubali ",
    termsAgreementLink: "Masharti na Vigezo",
    termsAgreementSuffix: " na Sera ya Faragha ya MOU-Guru.",
    signUpButton: "Jisajili",
    alreadyAccountText: "Tayari una akaunti?",
    signInLinkText: "Ingia",
  },
};
