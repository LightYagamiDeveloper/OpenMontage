---
repo: LightYagamiDeveloper/OpenMontage
tags: [roadmap]
---
# Roadmap

## Obiettivo

Mantenere un fork di OpenMontage, il sistema agentico open source di produzione video, con modifiche locali di sicurezza e CI.

## Fatto recente

- Fork documentato: README con indice completo e badge CI del fork (PR #14), CHANGELOG basato sulla storia git verificabile.
- 2026-11-21: unito il contributo di ottimizzazione delle immagini e rinnovati gli asset del repository (PR #1).
- CI aggiornata: checkout e setup-python alle versioni correnti (PR #15).
- Migrazione a `pyproject.toml` fatta: nella radice non c'è più `setup.py`; presenti `.python-version` e i file `requirements*.txt`.

## In corso

- Nessuna PR aperta.

## Prossimi passi

1. Riverificare i test: al piano di manutenzione del 22/12 risultavano 8 test falliti per l'ambiente.
2. Allineare le versioni Python dichiarate (`.python-version`, `pyproject.toml`, requisiti) e capire quale file delle dipendenze è la fonte.
3. Controllare le dipendenze di `requirements.txt`, `requirements-dev.txt` e `requirements-gpu.txt`.
4. Riportare all'upstream le correzioni di sicurezza e CI del fork, dove hanno senso.
5. Tenere `main` allineata all'upstream con un aggiornamento periodico.

## Problemi noti

- Test falliti per l'ambiente (8 al 22/12): da riverificare.
- La `main` del fork può essere disallineata dall'upstream.
- Dipendenze distribuite tra `pyproject.toml` e tre file `requirements`.

## Blocchi

- Licenza AGPL-3.0, da rispettare in ogni distribuzione.
- Ambiente Python con le dipendenze dev/GPU per eseguire i test.
- Decisione di Light su quanto mantenere il fork rispetto all'upstream.
