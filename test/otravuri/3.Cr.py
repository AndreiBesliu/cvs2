# Lista de otrăvuri a feliei 3.Cr (semnul din bara lui Easy 3Draw e cărămida; ADR 0231, alegerea 2a), 30.11.2026, alese de
# autor: semnul din bară (desenul, fondul, culorile, ordinea formelor, mărimea, viewBox-ul, ascunderea de cititorul de ecran)
# și semnul din pachet, care trebuie să rămână același desen.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


BD = 'extensii/trenulet/sursa/planificator/body.html'
PG = 'extensii/trenulet/pictograma.svg'
SINA = '<rect x="1" y="3" width="24" height="12" rx="2" fill="var(--fag)" stroke="var(--fag-margine)"/><path d="M1 6.5h24M1 11.5h24" stroke="var(--sant)" stroke-width="1.6"/>'

o('S01', BD, '<rect width="64" height="64" rx="14" fill="#dbe6ee"/>', SINA + '<rect width="64" height="64" rx="14" fill="#dbe6ee"/>', 'semn', 'șina de lemn rămasă lângă cărămidă')
o('S02', BD, '<rect width="64" height="64" rx="14" fill="#dbe6ee"/>', '', 'semn', 'cărămida fără fondul plăcuței')
o('S03', BD, 'fill="#e04637"', 'fill="#e04638"', 'semn', 'o culoare a cărămizii schimbată')
o('S04', BD, '<path d="M6 27.5 32 40.5V56.0L6 43.0Z" fill="#b02d22"/><path d="M58 27.5 32 40.5V56.0L58 43.0Z" fill="#8a2219"/>', '<path d="M58 27.5 32 40.5V56.0L58 43.0Z" fill="#8a2219"/><path d="M6 27.5 32 40.5V56.0L6 43.0Z" fill="#b02d22"/>', 'semn', 'formele în altă ordine')
o('S05', BD, '<svg width="24" height="24" viewBox="0 0 64 64">', '<svg width="26" height="18" viewBox="0 0 64 64">', 'semn', 'semnul turtit (mărimea veche a șinei)')
o('S06', BD, '<svg width="24" height="24" viewBox="0 0 64 64">', '<svg width="14" height="14" viewBox="0 0 64 64">', 'semn', 'semnul prea mic')
o('S07', BD, '<svg width="24" height="24" viewBox="0 0 64 64">', '<svg width="24" height="24" viewBox="0 0 26 18">', 'semn', 'viewBox-ul vechi (doar un colț al desenului)')
o('S08', BD, '<div class="marca" aria-hidden="true">', '<div class="marca">', 'semn', 'semnul citit de cititorul de ecran')
o('S09', PG, 'fill="#e04637"', 'fill="#d03a2c"', 'semn', 'semnul din pachet schimbat fără cel din bară')
o('S10', PG, '<rect width="64" height="64" rx="14" fill="#dbe6ee"/>', '<rect width="64" height="64" rx="14" fill="#f4ead8"/>', 'semn', 'fondul din pachet schimbat fără cel din bară')

SETURI = {
    'semn': ['test/unit/trenulet.semn.test.ts', 'test/unit/trenulet.test.ts'],
}
for x in O:
    assert x['vechi'] != x['nou'], x['id']
