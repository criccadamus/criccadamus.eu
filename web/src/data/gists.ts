export const GIST_OWNER = "criccadamus";

/** Profile gists, keyed by profile name; each holds `<name>.txt`. */
const PROFILE_GISTS = {
  "retail-details-profile": "58078b1ab69a4e68f07d118c5d57f321",
  "retail-plater-profile": "fe2f86c25a62cf654aceb3ec6a4795e4",
  "retail-elvui-profile": "642482b44a464b84e82284adcf39f9f7",
  "retail-edit-mode-profile": "6ce6306dd998d5654950f4de29f6ed48",
  "kagerou-profile": "092dcec9e40c9cd7c3fc58833ef26821",
};

export type ProfileName = keyof typeof PROFILE_GISTS;

function isProfileName(value: string): value is ProfileName {
  return value in PROFILE_GISTS;
}

export function getProfileGist(name: string): string | undefined {
  return isProfileName(name) ? PROFILE_GISTS[name] : undefined;
}

/** Macro gists, keyed `<version>-<class>`; each holds `<key>.json`. */
const MACRO_GISTS = {
  "retail-warrior": "b903af03034235a04fe65dcd24870044",
  "retail-druid": "1a09d5ffad529c02090f44ea93d19e66",
  "retail-evoker": "31c0777eb2529c393be03d46723d4dad",
  "retail-rogue": "9137e2f14fa51a84c748fbd4410528fa",
  "retail-priest": "1dfafd3e60b1249201ccfaf01c321a67",
  "retail-shaman": "ec2c34115e866ba136350115d5a987c5",
};

function isMacroName(value: string): value is keyof typeof MACRO_GISTS {
  return value in MACRO_GISTS;
}

export function getMacroGist(name: string): string | undefined {
  return isMacroName(name) ? MACRO_GISTS[name] : undefined;
}
