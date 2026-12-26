# Star UI for Kilo Code — fork cartoon/anime (v0.1.7)

Estensione VS Code con personaggio principale maschile **Chibi Swordman** (CC0, sonild) e 6
guest **Kenney Toon Characters** (CC0). Il resto della stanza e degli arredi è l'arte originale
di Star UI for Kilo Code (licenza solo non commerciale).

## Contenuto

- `star-ui-kilo-0.1.7.vsix` — estensione pronta da installare (non serve Node.js)
- `source/` — sorgenti modificati del fork (senza `node_modules`/`.git`)
- `tools/` — script per rigenerare gli asset e riapplicare le modifiche a un clone upstream
- `art-sources/` — pacchetti artistici CC0 di partenza

## Installazione su un altro computer

Prerequisiti: VS Code >= 1.90, estensione **Kilo Code** installata e funzionante.

1. Copia la cartella sul computer e installa il VSIX da terminale:

       code --install-extension star-ui-kilo-0.1.7.vsix --force

   In alternativa: VS Code → Estensioni → `...` → *Installa da VSIX...* → seleziona il file.

2. Ricarica la finestra: `Ctrl+Shift+P` → **Developer: Reload Window**.

3. Apri l'ufficio: icona ★ nella barra attività oppure comando **Star UI: Open the Office in an Editor Tab**.

4. Se non è già connesso: **Star UI: Connect to Kilo Code**. L'estensione installa da sola il
   plugin Kilo in `~/.config/kilo/plugin/star-ui-kilo.js`; se viene chiesto, ricarica la finestra.

Non serve copiare questa sessione di chat: il VSIX è autosufficiente.

## Ricostruire

    tools/rebuild.sh

Per rigenerare gli sprite: `python3 tools/generate_assets.py` (scrive in `source/media/assets`).
Per riapplicare le modifiche a un clone pulito dell'upstream:
`python3 tools/apply_code_changes.py /percorso/clone`.
