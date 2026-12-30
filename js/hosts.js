// hosts.js
// "Acasă la gazdă": the house rules of whoever was asked to the table. They go
// with what each of them is like, and aren't meant as the rules of a region. Nobody has `callOn: 'any'`: twenty or forty is called by whoever
// starts the trick, unless the player chose otherwise.

const HOSTS = {
  florea: { cruce: { bidAfter: 3, maxBid: 6 }, american: { sameRank: true } },
  vasile: { cruce: { mustBeat: false }, american: { sameRank: true, twosDraw: false } },
  patru: { cruce: { maxBid: 6, leadByTwo: true }, american: { sameRank: true, sayLast: true } },
  ileana: { cruce: { double: true }, american: { sayLast: true } },
  hans: { cruce: { leadByTwo: true }, american: { sayLast: true, drawUntil: false } },
  aron: { cruce: { bidAfter: 3 }, american: { twosDraw: false } },
};

/** Which rules differ from the usual ones at somebody's house. */
export const rulesAt = (id, game) => HOSTS[id]?.[game] ?? {};
/** Which of the house rules a game is played with aren't the ones in `than`. */
export const differing = (kind, options, than) => kind.house.filter((name) => (options[name] ?? kind.Rules.DEFAULTS[name]) !== (than[name] ?? kind.Rules.DEFAULTS[name]));
/** All the house rules there: the usual ones, with theirs on top. */
export const houseAt = (id, kind) => Object.fromEntries(kind.house.map((name) => [name, rulesAt(id, kind.id)[name] ?? kind.Rules.DEFAULTS[name]]));
