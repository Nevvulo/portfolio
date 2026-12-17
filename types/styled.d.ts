// import original module declarations
import "styled-components";

interface GenericTheme {
  background: string;
  backgroundSecondary: string;
  foreground: string;
  contrast: string;
  pure: string;
  textColor: string;
  textMuted: string;
  border: string;
  borderColor?: string;
  linkColor: string;
  postBackground: string;
  postImageLoadingBackground: string;
  postImageLoadingBackgroundShimmerRgb: string;
  postDescriptionText: string;
  postImageBoxShadow: string;
  subscriptionBackground: string;
  subscriptionText: string;
  difficultyBeginnerBackground: string;
  difficultyIntermediateBackground: string;
  difficultyAdvancedBackground: string;
  menuBackground: string;
  menuBorder: string;
  menuShadow: string;
  navbarBackground: string;
  navbarBorder: string;
  /** Not set by DarkTheme/LightTheme; read in a few places and always falsy. */
  isDark?: boolean;
}

// and extend them!
declare module "styled-components" {
  interface DefaultTheme extends GenericTheme {}
}
