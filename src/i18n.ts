import { useSyncExternalStore } from "react";

/**
 * Tiny i18n: one flat dictionary per language, `{name}` placeholders, English as the source of truth.
 * To add a language: add it to LANGUAGES, then add a dictionary typed `Dict` (the compiler lists missing keys).
 */
export const LANGUAGES = [
  { code: "en-US", name: "English (US)" },
  { code: "pt-BR", name: "Português (Brasil)" },
] as const;
export type Lang = (typeof LANGUAGES)[number]["code"];

const en = {
  // common
  "common.back": "Back",
  "common.loading": "Loading…",
  "common.noState": "No state available.",
  "common.device": "Device",
  "common.yes": "Yes",
  "common.no": "No",
  "common.cancel": "Cancel",
  "common.off": "Off",
  "common.unknown": "Unknown",
  "common.active": "active",

  // home
  "home.settings": "Settings",
  "home.tryAgain": "Try again",
  "home.loadingDevices": "Loading devices…",
  "home.turnOff": "Turn off",
  "home.turnOn": "Turn on",
  "home.liveFailed": "Live updates: couldn't connect",
  "home.liveStatus": "Live updates: {status}",

  // detail
  "detail.liveOn": "Live updates on",
  "detail.liveOff": "Live updates off",
  "detail.live": "Live",
  "detail.offline": "Offline",
  "detail.noControls": "This device type doesn't have controls yet.",
  "report.copy": "Copy device report",
  "report.copied": "Copied",
  "report.hint": "Paste it in a GitHub issue to help add support. No device IDs, names or locations are included.",

  // air conditioner
  "ac.roomTemp": "Room temperature",
  "ac.modeOn": "{mode} · on",
  "ac.targetTemp": "Target temperature",
  "ac.turnOnToChange": "turn the unit on to change it",
  "ac.notInMode": "not available in {mode} mode",
  "ac.lower": "Lower",
  "ac.raise": "Raise",
  "ac.mode": "Mode",
  "ac.fanSpeed": "Fan speed",
  "ac.slower": "Slower",
  "ac.faster": "Faster",
  "ac.levelN": "Level {n}",
  "ac.swing": "Swing (up / down)",
  "ac.displayLight": "Display light",
  "ac.timer": "Timer",
  "common.open": "Open ›",
  "ac.otherSettings": "Other settings",

  // timers
  "timer.title": "Timer",
  "timer.noTimers": "This device has no timers available.",
  "timer.turnOffIn": "Turn off in",
  "timer.turnOnIn": "Turn on in",
  "timer.sleep": "Sleep timer",
  "timer.left": "{time} left",
  "timer.hours": "Hours",
  "timer.minutes": "Minutes",
  "timer.set": "Set",

  // washer
  "washer.status": "Status",
  "washer.details": "Details",
  "washer.delayedEnd": "Delayed end",
  "washer.totalTime": "Total time",

  // settings
  "settings.title": "Settings",
  "settings.language": "Language",
  "settings.region": "Region",
  "settings.serverRegion": "Server",
  "settings.country": "Country",
  "settings.countryHint": "(2 letters, as in your ThinQ account)",
  "settings.token": "Access token (PAT)",
  "settings.tokenSaved": "A token is saved in your system keychain. To revoke it completely, also delete it on",
  "settings.lgTokenPage": "LG's token page",
  "settings.removeToken": "Remove token",
  "settings.removeConfirm": "Remove it from this computer?",
  "settings.yesRemove": "Yes, remove",
  "settings.noTokenHelp":
    "Create a personal token on LG's site (personal, non-commercial use only), copy it and paste it below. It is stored in your system keychain. The panel closes when the browser opens: click the menu bar icon again to come back.",
  "settings.openTokenPage": "Open LG token page ↗",
  "settings.patPlaceholder": "Personal Access Token",
  "settings.save": "Save",
  "settings.live": "Live updates",
  "settings.liveCouldntConnect": "Couldn't connect. Live updates are paused.",
  "settings.liveStatus": "Status: {status}",
  "settings.lastEvent": "last event {time}",
  "settings.reconnect": "Reconnect",
  "settings.disclaimer": "Independent open-source project. Not affiliated with LG Electronics.",
  "settings.about": "About Roost",

  // about
  "about.title": "About",
  "about.version": "Version {version}",
  "about.tagline": "A menu bar app to monitor and control your LG ThinQ appliances.",
  "about.notAffiliated": "Not affiliated with LG",
  "about.disclaimer":
    "Roost is an independent, open-source project. It is not affiliated with, endorsed by or sponsored by LG Electronics. LG and ThinQ are trademarks of their respective owners.",
  "about.howItWorks": "How it works",
  "about.privacy":
    "Roost talks only to LG's official ThinQ Connect API, using your own personal access token. The token stays in your system keychain, and nothing is sent anywhere else.",
  "about.personalUse": "LG limits personal access tokens to personal, non-commercial use.",
  "about.project": "Project",
  "about.github": "Source code on GitHub ↗",
  "about.issues": "Issues and suggestions ↗",
  "about.license": "Free software under the MIT license.",

  // region names
  "region.kic": "South Asia, East Asia and Pacific",
  "region.aic": "America",
  "region.eic": "Europe, Middle East, Africa",

  // live status
  "live.connected": "connected",
  "live.connecting": "connecting…",
  "live.disconnected": "disconnected",
  "live.off": "off",

  // errors
  "error.noChange": "LG accepted the command, but the device did not report any change within 15 seconds.",

  // tray menu
  "tray.open": "Open Roost",
  "tray.quit": "Quit",

  // values: modes, fan, states
  "v.COOL": "Cool",
  "v.HEAT": "Heat",
  "v.AIR_DRY": "Dry",
  "v.FAN": "Fan",
  "v.AUTO": "Auto",
  "v.AIR_CLEAN": "Clean",
  "v.LOW": "Low",
  "v.MID": "Medium",
  "v.HIGH": "High",
  "v.ON": "On",
  "v.OFF": "Off",
  "v.NORMAL": "Normal",
  "v.STEAM_SOFTENING": "Steam softening",
  "v.INITIAL": "Idle",
  "v.DETECTING": "Detecting",
  "v.RINSING": "Rinsing",
  "v.RUNNING": "Running",
  "v.END": "Finished",
  "v.RESERVED": "Scheduled",
  "v.RESERVE_RUNNING": "Scheduled",
  "v.COOL_DOWN": "Cooling down",
  "v.DRYING": "Drying",
  "v.ERROR": "Error",
  "v.RINSE_HOLD": "Rinse hold",
  "v.REFRESHING": "Refreshing",
  "v.PAUSE": "Paused",
  "v.SLEEP": "Sleeping",
  "v.SPINNING": "Spinning",
  "v.POWER_OFF": "Power off",
  "v.START": "Start",
  "v.STOP": "Stop",
  "v.WAKE_UP": "Wake up",
  "f.cycleCount": "Cycle count",
  "f.detergentSetting": "Detergent setting",
} as const;

export type Key = keyof typeof en;
type Dict = Record<Key, string>;

const ptBR: Dict = {
  "common.back": "Voltar",
  "common.loading": "Carregando…",
  "common.noState": "Nenhum estado disponível.",
  "common.device": "Aparelho",
  "common.yes": "Sim",
  "common.no": "Não",
  "common.cancel": "Cancelar",
  "common.off": "Desligado",
  "common.unknown": "Desconhecido",
  "common.active": "ativo",

  "home.settings": "Configurações",
  "home.tryAgain": "Tentar de novo",
  "home.loadingDevices": "Carregando aparelhos…",
  "home.turnOff": "Desligar",
  "home.turnOn": "Ligar",
  "home.liveFailed": "Atualização ao vivo: não conectou",
  "home.liveStatus": "Atualização ao vivo: {status}",

  "detail.liveOn": "Atualização ao vivo ligada",
  "detail.liveOff": "Atualização ao vivo desligada",
  "detail.live": "Ao vivo",
  "detail.offline": "Offline",
  "detail.noControls": "Este tipo de aparelho ainda não tem controles.",
  "report.copy": "Copiar relatório do aparelho",
  "report.copied": "Copiado",
  "report.hint":
    "Cole em uma issue do GitHub para ajudar a adicionar suporte. Não inclui IDs, nomes nem locais do aparelho.",

  "ac.roomTemp": "Temperatura do ambiente",
  "ac.modeOn": "{mode} · ligado",
  "ac.targetTemp": "Temperatura desejada",
  "ac.turnOnToChange": "ligue o aparelho para alterar",
  "ac.notInMode": "indisponível no modo {mode}",
  "ac.lower": "Diminuir",
  "ac.raise": "Aumentar",
  "ac.mode": "Modo",
  "ac.fanSpeed": "Velocidade do ventilador",
  "ac.slower": "Mais lento",
  "ac.faster": "Mais rápido",
  "ac.levelN": "Nível {n}",
  "ac.swing": "Oscilar (cima / baixo)",
  "ac.displayLight": "Luz do visor",
  "ac.timer": "Timer",
  "common.open": "Abrir ›",
  "ac.otherSettings": "Outras configurações",

  "timer.title": "Timer",
  "timer.noTimers": "Este aparelho não tem timers disponíveis.",
  "timer.turnOffIn": "Desligar em",
  "timer.turnOnIn": "Ligar em",
  "timer.sleep": "Timer de sono",
  "timer.left": "faltam {time}",
  "timer.hours": "Horas",
  "timer.minutes": "Minutos",
  "timer.set": "Definir",

  "washer.status": "Situação",
  "washer.details": "Detalhes",
  "washer.delayedEnd": "Fim adiado",
  "washer.totalTime": "Tempo total",

  "settings.title": "Configurações",
  "settings.language": "Idioma",
  "settings.region": "Região",
  "settings.serverRegion": "Servidor",
  "settings.country": "País",
  "settings.countryHint": "(2 letras, como na sua conta ThinQ)",
  "settings.token": "Token de acesso (PAT)",
  "settings.tokenSaved": "Há um token salvo no chaveiro do sistema. Para revogá-lo por completo, apague-o também na",
  "settings.lgTokenPage": "página de tokens da LG",
  "settings.removeToken": "Remover token",
  "settings.removeConfirm": "Remover deste computador?",
  "settings.yesRemove": "Sim, remover",
  "settings.noTokenHelp":
    "Crie um token pessoal no site da LG (somente uso pessoal e não comercial), copie e cole abaixo. Ele fica guardado no chaveiro do sistema. O painel fecha quando o navegador abre: clique no ícone da barra de menus para voltar.",
  "settings.openTokenPage": "Abrir página de tokens da LG ↗",
  "settings.patPlaceholder": "Token de acesso pessoal",
  "settings.save": "Salvar",
  "settings.live": "Atualização ao vivo",
  "settings.liveCouldntConnect": "Não foi possível conectar. A atualização ao vivo está pausada.",
  "settings.liveStatus": "Situação: {status}",
  "settings.lastEvent": "último evento {time}",
  "settings.reconnect": "Reconectar",
  "settings.disclaimer": "Projeto independente e de código aberto. Sem vínculo com a LG Electronics.",
  "settings.about": "Sobre o Roost",

  "about.title": "Sobre",
  "about.version": "Versão {version}",
  "about.tagline": "Um app de barra de menus para acompanhar e controlar seus aparelhos LG ThinQ.",
  "about.notAffiliated": "Sem vínculo com a LG",
  "about.disclaimer":
    "O Roost é um projeto independente e de código aberto. Não tem vínculo, aprovação nem patrocínio da LG Electronics. LG e ThinQ são marcas registradas de seus respectivos donos.",
  "about.howItWorks": "Como funciona",
  "about.privacy":
    "O Roost conversa apenas com a API oficial ThinQ Connect da LG, usando o seu próprio token de acesso pessoal. O token fica no chaveiro do sistema, e nada é enviado para outro lugar.",
  "about.personalUse": "A LG limita os tokens de acesso pessoal ao uso pessoal e não comercial.",
  "about.project": "Projeto",
  "about.github": "Código-fonte no GitHub ↗",
  "about.issues": "Problemas e sugestões ↗",
  "about.license": "Software livre sob a licença MIT.",

  "region.kic": "Sul da Ásia, Leste da Ásia e Pacífico",
  "region.aic": "Américas",
  "region.eic": "Europa, Oriente Médio e África",

  "live.connected": "conectado",
  "live.connecting": "conectando…",
  "live.disconnected": "desconectado",
  "live.off": "desligado",

  "error.noChange": "A LG aceitou o comando, mas o aparelho não informou nenhuma mudança em 15 segundos.",

  "tray.open": "Abrir Roost",
  "tray.quit": "Sair",

  "v.COOL": "Resfriar",
  "v.HEAT": "Aquecer",
  "v.AIR_DRY": "Desumidificar",
  "v.FAN": "Ventilar",
  "v.AUTO": "Auto",
  "v.AIR_CLEAN": "Limpeza",
  "v.LOW": "Baixa",
  "v.MID": "Média",
  "v.HIGH": "Alta",
  "v.ON": "Ligado",
  "v.OFF": "Desligado",
  "v.NORMAL": "Normal",
  "v.STEAM_SOFTENING": "Amaciamento a vapor",
  "v.INITIAL": "Parada",
  "v.DETECTING": "Detectando",
  "v.RINSING": "Enxaguando",
  "v.RUNNING": "Lavando",
  "v.END": "Concluída",
  "v.RESERVED": "Agendada",
  "v.RESERVE_RUNNING": "Agendada",
  "v.COOL_DOWN": "Resfriando",
  "v.DRYING": "Secando",
  "v.ERROR": "Erro",
  "v.RINSE_HOLD": "Pausa no enxágue",
  "v.REFRESHING": "Renovando",
  "v.PAUSE": "Pausada",
  "v.SLEEP": "Em repouso",
  "v.SPINNING": "Centrifugando",
  "v.POWER_OFF": "Desligada",
  "v.START": "Iniciar",
  "v.STOP": "Parar",
  "v.WAKE_UP": "Despertar",
  "f.cycleCount": "Total de ciclos",
  "f.detergentSetting": "Dosagem de sabão",
};

const dictionaries: Record<Lang, Dict> = { "en-US": en, "pt-BR": ptBR };

const STORAGE_KEY = "lg.language";

/** First run: Portuguese if the system language is Portuguese, English otherwise. */
export function defaultLanguage(system: string): Lang {
  return /^pt\b/i.test(system) ? "pt-BR" : "en-US";
}

function load(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (LANGUAGES.some((l) => l.code === saved)) return saved as Lang;
  } catch {
    /* no storage (tests): use the default */
  }
  return defaultLanguage(typeof navigator === "undefined" ? "" : (navigator.language ?? ""));
}

let current: Lang = load();
const listeners = new Set<() => void>();

export const getLanguage = () => current;

export function setLanguage(lang: Lang) {
  if (lang === current) return;
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

/** Re-renders the component that calls it when the language changes (call it once, in the root). */
export function useLanguage(): Lang {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
}

/** Translates a key in the current language; `{name}` placeholders come from `params`. */
export function tr(key: Key, params?: Record<string, string | number>): string {
  const text = dictionaries[current][key] ?? en[key];
  return params ? text.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? `{${k}}`)) : text;
}

/** "powerSaveEnabled" -> "Power save enabled" (English fallback for names that have no translation). */
export const humanize = (s: string) =>
  s
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/^\w/, (c) => c.toUpperCase());

/** A value the API sends in capitals (a mode, a washer state…), translated when known, else humanized. */
export function term(raw: string): string {
  const key = `v.${raw}` as Key;
  return key in en ? tr(key) : humanize(raw);
}

/** A property name from a device profile, translated when known, else humanized. */
export function fieldLabel(name: string): string {
  const key = `f.${name}` as Key;
  return key in en ? tr(key) : humanize(name);
}

/** Time of day in the current language, e.g. for "last event". */
export const timeOfDay = (d = new Date()) => d.toLocaleTimeString(current);

/** The live-updates status ("connected", "connecting…", …) in the current language; errors stay as they are. */
export function liveText(status: string): string {
  const known: Record<string, Key> = {
    connected: "live.connected",
    "connecting…": "live.connecting",
    disconnected: "live.disconnected",
    off: "live.off",
  };
  return known[status] ? tr(known[status]) : status;
}
