# Pending

## Stop the Keychain prompt on every launch (macOS dev builds)

Why it happens: `tauri dev` rebuilds the binary with a new ad-hoc signature each time, so macOS treats it as a
different app and asks for Keychain access again. The code already keeps everything in a single Keychain item
and reads it once per run, so there is at most one prompt per launch. A stable signing identity removes it.

Steps (about 2 minutes):

1. Keychain Access → Certificate Assistant → Create a Certificate…
   - Name: `Roost Dev`
   - Identity Type: Self Signed Root
   - Certificate Type: Code Signing
2. Check it is recognised:
   ```bash
   security find-identity -v -p codesigning
   ```
   If it shows `CSSMERR_TP_NOT_TRUSTED`: open the certificate → Trust → Code Signing → Always Trust.
3. Tell the project which certificate to use (the file is git-ignored):
   ```bash
   echo "Roost Dev" > src-tauri/.sign-identity
   ```
4. Restart `npm run tauri dev`. When macOS asks about the Keychain, choose **Always Allow**.
5. Verify: relaunch after a rebuild; no prompt should appear. `codesign -dv src-tauri/target/debug/roost`
   should no longer say `Signature=adhoc`.

Notes:
- The signing hook is `src-tauri/scripts/sign-and-run.sh` (wired through `src-tauri/.cargo/config.toml`).
  It does nothing unless an identity is configured.
- Do not use a company/distribution certificate for this personal project.
- Release builds signed with a stable identity don't need this.

## Also open (postponed earlier)

- Test on the real "Ar Escritório": Heat mode below 18 °C (`heatTargetTemperature`) and the timers.
- Ask LG for written consent before publishing (PAT terms: personal, non-commercial use only).
- Publish prep: README, license, icon.

## Lavadora (somente leitura)
- Os botões Start/Stop/Power off/Wake up foram removidos: não funcionaram na lavadora real (Start não fez nada). O painel só mostra o que a máquina informa.
- Para voltar a tentar: ativar o "Remote Start" na máquina, enviar Start e conferir a resposta da API (os comandos estão no profile: `operation.washerOperationMode`).
- Com a máquina em POWER_OFF a API recusa qualquer comando (erro 2304).
- Opcional: timer de término (`relativeHourToStop`, 3 a 19 h, gravável).
- Pedir à LG para expor os programas (ciclo, temperatura, centrifugação) da lavadora.

## Base open source (feito, falta decidir)
- (feito) Licença MIT adicionada.
- Ícone do app e revisão final do README.
- Pedir à LG o consentimento por escrito antes de divulgar (e, de quebra, sugerir expor som e programas da lavadora).
- Substituir o fixture do ar-condicionado (reconstruído) por uma captura real completa.

## Menu bar (testar no Mac)
- Ícone na barra de menus: clique abre/fecha o painel ancorado; clique fora fecha; botão direito: Open / Quit.
- (feito) Painel conferido em 2 monitores com escalas diferentes. Falta confirmar o ícone no tema claro/escuro.
- Windows/Linux: a posição do painel (acima da barra de tarefas) e o ícone da bandeja não foram testados.
- Gerar o app: `npm run tauri build` (ver bundle em src-tauri/target/release/bundle/).

## Nome: Roost (decidido)
- Nome do app: Roost, sem "LG" no nome. A LG só aparece na descrição ("usa a API ThinQ Connect; sem afiliação").
- Ao criar o repositório: nome `roost` (ou `roost-menubar` se estiver ocupado na sua conta) e topics `menu-bar`, `smart-home`, `lg-thinq`, `tauri`, `macos`.
- Reiniciar o `npm run tauri dev` (o nome do pacote mudou). Na 1ª abertura o PAT migra do keychain antigo e é preciso escolher região/país de novo.
- Opcional: renomear a pasta do projeto de `lg-control` para `roost` (fechar o `tauri dev` antes).

## Known limitation: popover position with a secondary monitor to the right

tao reports each monitor's geometry in that monitor's own pixels, so with a secondary monitor placed to the
right of the primary one, its raw numbers can overlap the primary's range and the popover may open on the
primary. Secondary monitors on the left (or the layout tested on the author's machine) are fine. The placement
math is in `src-tauri/src/tray.rs` (`place`) with unit tests; add a case there when someone reports a layout.
