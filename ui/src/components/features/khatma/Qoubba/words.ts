import type { Lang } from "@/i18n/dictionaries";

const fr = {
  shelf: "Vos khatmas dans la vitrine", add: "Nouvelle khatma",
  hint: "Faites tourner la vitrine, touchez un livre pour l'ouvrir",
  done: "Khatma terminée", readers: "{n} lecteurs : {names}", solo: "Lecture personnelle",
  goal: "Objectif : {n} jours", since: "Commencée le {d}",
  free: "Une place vous attend", freeText: "Commencez une khatma, ou rejoignez celle d'un proche avec son code.",
  del: "Supprimer cette khatma", leave: "Quitter cette khatma",
  "ask.solo": "Supprimer « {title} » ?", "ask.shared": "Supprimer « {title} » pour tous ?", "ask.member": "Quitter « {title} » ?",
  "why.solo": "Vous êtes à {pct} %, {place}. Cette progression et son historique seront effacés définitivement.",
  "why.shared": "Vous l'avez créée : elle disparaîtra aussi pour {names}. La progression et l'historique seront effacés définitivement.",
  "why.member": "Elle sort de votre vitrine. {owner} et les autres lecteurs gardent la leur, avec la progression.",
  keep: "Garder", "do.solo": "Supprimer", "do.shared": "Supprimer pour tous", "do.member": "Quitter",
  "ok.deleted": "« {title} » est supprimée", "ok.left": "Vous avez quitté « {title} »",
  failed: "La khatma n'a pas été supprimée. Vérifiez votre connexion, puis réessayez.",
};
const en: typeof fr = {
  shelf: "Your khatmas in the showcase", add: "New khatma",
  hint: "Turn the showcase, touch a book to open it",
  done: "Khatma completed", readers: "{n} readers: {names}", solo: "Reading on your own",
  goal: "Goal: {n} days", since: "Started on {d}",
  free: "This place is waiting for you", freeText: "Start a khatma, or join someone's with their code.",
  del: "Delete this khatma", leave: "Leave this khatma",
  "ask.solo": "Delete “{title}”?", "ask.shared": "Delete “{title}” for everyone?", "ask.member": "Leave “{title}”?",
  "why.solo": "You are at {pct}%, {place}. This progress and its history will be erased for good.",
  "why.shared": "You created it, so it will also disappear for {names}. The progress and history will be erased for good.",
  "why.member": "It leaves your showcase. {owner} and the other readers keep theirs, with its progress.",
  keep: "Keep it", "do.solo": "Delete", "do.shared": "Delete for everyone", "do.member": "Leave",
  "ok.deleted": "“{title}” is deleted", "ok.left": "You left “{title}”",
  failed: "The khatma was not deleted. Check your connection, then try again.",
};
const ar: typeof fr = {
  shelf: "ختماتك في الخزانة", add: "ختمة جديدة",
  hint: "أدر الخزانة، والمس كتابًا لفتحه",
  done: "ختمة مكتملة", readers: "{n} قرّاء: {names}", solo: "قراءة فردية",
  goal: "الهدف: {n} يومًا", since: "بدأت يوم {d}",
  free: "هذا المكان ينتظرك", freeText: "ابدأ ختمة، أو انضمّ إلى ختمة قريب لك برمزها.",
  del: "حذف هذه الختمة", leave: "مغادرة هذه الختمة",
  "ask.solo": "حذف «{title}»؟", "ask.shared": "حذف «{title}» للجميع؟", "ask.member": "مغادرة «{title}»؟",
  "why.solo": "وصلت إلى {pct}%، {place}. سيُمحى هذا التقدّم وسجلّه نهائيًا.",
  "why.shared": "أنت من أنشأها، لذلك ستختفي أيضًا عند {names}. سيُمحى التقدّم والسجلّ نهائيًا.",
  "why.member": "ستخرج من خزانتك. ويحتفظ بها {owner} وباقي القرّاء مع تقدّمها.",
  keep: "الاحتفاظ بها", "do.solo": "حذف", "do.shared": "حذف للجميع", "do.member": "مغادرة",
  "ok.deleted": "حُذفت «{title}»", "ok.left": "غادرت «{title}»",
  failed: "لم تُحذف الختمة. تحقّق من اتصالك ثم أعد المحاولة.",
};
export const QOUBBA_WORDS: Record<Lang, typeof fr> = { fr, en, ar };
