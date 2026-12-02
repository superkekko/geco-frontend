// Filtro dei menù "seleziona utente" per ruolo — vedi AccessService::$rolePermissions
// nel BE per i nomi canonici dei gruppi. `user.gruppo` è una stringa con gruppi
// multipli separati da virgola (es. "Project Manager,Seller"), stesso formato
// letto da AccessService::canDo().
//
// NOTA project.pmo: non esiste un gruppo "PMO" dedicato in AccessService — ho
// assunto Project Manager + Project Supervisor come pool più sensato. Se in
// pratica il PMO è un ruolo diverso, va solo aggiornata la voce PROJECT_PMO qui sotto.
export const ROLE_GROUPS = {
  CLIENT_ASSIGNEE:    ['Seller', 'Seller Supervisor'],
  CLIENT_SUPERVISOR:  ['Seller Supervisor'],
  PROJECT_MANAGER:    ['Project Manager'],
  PROJECT_SUPERVISOR: ['Project Supervisor'],
  PROJECT_PMO:        ['Project Manager', 'Project Supervisor'],
  PROJECT_TECH:       ['Tech Leader'],
  PROJECT_SELLER:     ['Seller', 'Seller Supervisor'],
  QUOTATION_ASSIGNEE: ['Seller', 'Seller Supervisor'],
  TASK_ASSIGNEE:      ['User', 'Tech Leader', 'Project Manager'],
  ISSUE_ASSIGNEE:     ['User', 'Tech Leader', 'Project Manager'],
};

/**
 * Filtra `users` tenendo solo chi appartiene ad almeno uno dei `roles`.
 * Se il filtro non lascia nessuno (es. nessun Seller Supervisor configurato
 * in azienda), ripiega sulla lista completa invece di lasciare il campo
 * senza opzioni selezionabili.
 */
export function usersInRoles(users, roles) {
  const filtered = users.filter((u) => {
    const groups = (u.gruppo || '').split(',').map((g) => g.trim());
    return groups.some((g) => roles.includes(g));
  });
  return filtered.length ? filtered : users;
}

/**
 * True se `groupString` (es. "Project Manager,Seller", il campo user.group/gruppo)
 * contiene almeno uno dei `roles` richiesti. Comodo per gating di UI basato sul
 * ruolo dell'utente corrente (a differenza di usersInRoles, che filtra una lista
 * di utenti candidati per un select).
 */
export function hasRole(groupString, roles) {
  const groups = (groupString || '').split(',').map((g) => g.trim());
  return groups.some((g) => roles.includes(g));
}

// Chi può generare un timesheet per conto di un altro utente (vedi anche
// AccessService::$rolePermissions — 'timesheet-add-others' nel BE, stesso
// elenco di ruoli qui; Admin/SuperAdmin passano comunque per il wildcard '*').
export const TIMESHEET_GENERATE_FOR_OTHERS = ['Human Resource', 'Accounting', 'Admin'];

// Chi può inserire/rimuovere voci previsionali (costi/ricavi futuri) nella
// tab Economics di un progetto — vedi AccessService::$rolePermissions,
// permesso 'prj-edit' nel BE (Admin passa comunque per il wildcard '*').
export const PROJECT_FORECAST_EDIT = ['Project Manager', 'Admin'];