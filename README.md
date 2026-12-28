# JR PRO Bygg – Narzędzia, wzory umów i pism

Aplikacja desktopowa (Windows i macOS) dla JR Pro Bygg AB.

## Co potrafi
- **10 wzorów dokumentów** (każdy w PL / SV / EN, eksport PDF i Word, z logo i danymi firmy):
  umowa o roboty budowlane, umowa podwykonawcza, zlecenie zmiany (ÄTA), protokół odbioru, oferta,
  pismo ogólne, wezwanie do zapłaty, protokół ze spotkania, zlecenie pracy, raport dzienny z budowy.
- **Narzędzia** (PDF, Word, Excel): kosztorys/BOQ, faktura z ROT, ewidencja czasu pracy (miesiąc, wielu pracowników),
  budżet vs rzeczywistość, harmonogram Gantta.
- Kalkulator VAT / ROT / marży, rejestr klientów i projektów, numeracja dokumentów (np. QUO-2027-001),
  wersje robocze, historia wygenerowanych plików.

## Gdzie zapisuje
`Pulpit\JR PRO Bygg AB\Dokumenty wygenerowane\...` oraz dane w `Pulpit\JR PRO Bygg AB\Narzędzia JR PRO\dane`.
Istniejące pliki nigdy nie są nadpisywane (dopisywany jest numer „(2)”).

## Uruchomienie z kodu
```
npm install
npm start
npm test
```
## Budowanie paczek
```
npm run dist:win    # Windows (NSIS + portable) – na Windows
npm run dist:mac    # macOS (dmg + zip) – na Macu
```
Aplikacja nie jest podpisana certyfikatem (Windows SmartScreen / macOS Gatekeeper pokażą ostrzeżenie – patrz pliki CZYTAJ).

## Uwagi prawne
Wzory umów i pism mają charakter roboczy i nie są poradą prawną – przed użyciem zalecana weryfikacja przez prawnika.
Domyślna opłata za przypomnienie (60 SEK) i odsetki są wartościami do sprawdzenia. Bankgiro/IBAN uzupełnij w Ustawieniach.
