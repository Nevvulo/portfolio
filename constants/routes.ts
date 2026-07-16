// Work history timeline (formerly /projects)
enum WORK {
  ROOT = "/work",
  MAINTAINED = "/work/maintained",
  PROJECT = "/work/:id",
  FLUX = "/work/flux",
  UNLOAN = "/work/unloan",
  POPLET = "/work/poplet",
  ZBOT = "/work/zbot",
  DANK_MEMER = "/work/dankmemer",
  POWERCORD = "/work/powercord",
}

const ROOT = "/";
// Merged about + contact page
const INFO = "/info";
// Software/games gallery (formerly /software)
const PROJECTS = "/projects";

enum BLOG {
  ROOT = "/blog",
  POST = "/blog/:id",
}

enum AUTH {
  SIGN_IN = "/sign-in",
  SIGN_UP = "/sign-up",
  ACCOUNT = "/account",
}

export const ROUTES = {
  ROOT,
  INFO,
  PROJECTS,
  WORK,
  BLOG,
  AUTH,
};
