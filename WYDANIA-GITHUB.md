# Wydania i automatyczne aktualizacje (GitHub Actions)

1. Utwórz repozytorium na GitHubie (najlepiej publiczne – aktualizacje pobierane są bez tokenu) i wgraj tam zawartość tego folderu.
2. Wypuszczenie wersji: zmień `version` w `package.json`, potem
   `git tag v1.1.2 && git push origin v1.1.2` (albo Actions → Release → Run workflow).
3. Workflow `.github/workflows/release.yml` zbuduje na prawdziwym Windowsie `Setup.exe` (NSIS) i wersję przenośną, a na macOS `dmg` i `zip` (Intel + Apple Silicon) i opublikuje je w Releases.
4. Zainstalowana z takiego wydania aplikacja sprawdza przy starcie, czy jest nowsza wersja.
   - Windows: pokazuje „Dostępna nowa wersja” → „Zainstaluj i uruchom ponownie” (działa bez podpisu certyfikatem).
   - macOS: aplikacja niepodpisana nie może aktualizować się sama – pokazuje przycisk „Pobierz” otwierający stronę wydania. Pełna auto-aktualizacja na Macu wymaga podpisu Apple Developer (99 USD/rok).
5. Paczki zbudowane lokalnie (zipy z tego folderu) nie mają wbudowanego adresu aktualizacji, więc aktualizacji nie sprawdzają.
