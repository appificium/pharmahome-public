# PharmaHome hosted: note operative

PharmaHome supporta un modello **ibrido**:

1. **Self-hosted per famiglia** (consigliato): chi scarica la repo la mette
   sulla propria VPS, configura il proprio Supabase lato server
   (`SUPABASE_URL` + `SUPABASE_PUBLISHABLE_KEY` in `.env`, vedi README) e
   invita i familiari con il link del sito. Nessun wizard sui telefoni.
2. **Hosted multi-famiglia**: un'unica istanza ospita più famiglie che non
   vogliono crearsi un proprio Supabase. Stesso container e stesso database,
   con `PHARMAHOME_HOSTED_MODE=true`, nome istanza proprio e registrazioni
   aperte o chiuse (`PHARMAHOME_ALLOW_SIGNUPS`).
3. **Fallback browser**: senza configurazione server, il setup guidato
   collega il Supabase dell'utente nel browser (localStorage).

Nessun pagamento, tier o Stripe è integrato in questa fase: l'hosted è solo
predisposto. Un eventuale piano a pagamento va progettato a parte.

## Isolamento tra famiglie (multi-tenant)

L'isolamento non dipende dall'interfaccia ma dalle policy **Row Level
Security** di `supabase/install.sql`, verificate nello script:

- RLS attiva su `app_users`, `houses`, `house_members`, `medicines`,
  `waste_records` e tabelle catalogo.
- Case, farmaci e storico smaltimento sono leggibili/modificabili solo dai
  membri della casa (`public.is_house_member(house_id)`); solo il
  proprietario aggiunge/rimuove membri e rinomina/elimina la casa.
- Un utente vede solo il proprio profilo e quelli dei co-membri delle sue
  case; la ricerca per invito (`lookup_user_by_username`) espone solo
  id + username ed è riservata agli utenti autenticati.
- Cataloghi farmaci: sola lettura per gli autenticati, scrittura solo da
  terminale con chiave `service_role` (mai nel browser).
- La chiave publishable/anon è pubblica per design: chiunque può leggerla
  dal sito, ma senza account e membership non accede ai dati delle case.

Prima di aprire un'istanza hosted a terzi, riesegui `install.sql` sul
progetto di produzione e fai un test con tre attori: anonimo con chiave
publishable, utente A membro di una casa, utente B non membro. B non deve
vedere né modificare case/farmaci di A.

## Registrazioni

`PHARMAHOME_ALLOW_SIGNUPS=false` nasconde la registrazione nell'interfaccia,
ma **non basta**: per chiuderla davvero disabilita le registrazioni anche in
Supabase > Authentication > Providers/Settings. Per un'istanza familiare
chiusa è consigliato: registri i familiari, poi chiudi entrambe.

In Supabase configura anche Site URL e Redirect URLs sul dominio
dell'istanza (conferma email e reset password) e valuta conferma email
obbligatoria per l'hosted pubblico.

## Responsabilità se ospiti dati altrui

I farmaci in armadietto sono dati sanitari. Se ospiti altre famiglie
diventi responsabile del trattamento: prima di farlo servono almeno

- informativa privacy e termini propri dell'istanza (quelli in-app sono un
  modello da adattare, non consulenza legale);
- base giuridica/consenso, diritti degli utenti (accesso, cancellazione
  account e dati), tempi di conservazione;
- backup regolari del database Supabase e prova di ripristino;
- aggiornamenti di sicurezza (container, dipendenze, policy RLS) e
  monitoraggio accessi/errori;
- piano per incidenti e notifiche, contatti di supporto;
- valutazione su dove risiedono i dati (regione Supabase) e sui
  sub-responsabili.

Per la sola famiglia, con database proprio, questi oneri restano minimi:
è il motivo per cui il self-hosted è la strada consigliata e l'hosted va
aperto solo consapevolmente.
