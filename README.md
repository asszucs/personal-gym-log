# Personal Gym Log


Interactive workout logs inside Obsidian notes: choose muscle groups, collapse exercises, and log weight, reps and RPE with buttons to add sets and exercises.


## Status


Version 1.0.0 is published in the [Obsidian community directory](https://community.obsidian.md/plugins/personal-gym-log) and has passed automated review. Desktop rendering and automated persistence checks passed. Physical iPhone testing is still pending.


## Features


- Muscle-group presets and custom names.
- Session plan and targets.
- Collapsible exercise cards, an exercise selector, and custom exercise names.
- Weight in kg or lb, whole-number reps, and RPE in half-point increments.
- Add-set and add-exercise buttons.
- Data saved as readable JSON in the same Markdown note, suitable for syncing.


## Installation

### Community directory (desktop and iOS)

Open **Settings → Community plugins → Browse**, search for **Personal Gym Log**, then install and enable it. You can also use [Add to Obsidian on the plugin page](https://community.obsidian.md/plugins/personal-gym-log). Open your workout note in Reading view to use the controls.

### Beta installation with BRAT


As an alternative to the community directory:


1. Install **BRAT** from Obsidian's community directory and enable it.
2. In BRAT settings, choose **Add beta plugin** and enter `https://github.com/asszucs/personal-gym-log`.
3. Enable **Personal Gym Log** in the installed community plugins list.


BRAT supports desktop and mobile. This route does not require the gym plugin to have a community-directory listing.


### Manual desktop installation


Copy `main.js`, `manifest.json`, and `styles.css` into `.obsidian/plugins/personal-gym-log/` in your vault. Restart Obsidian, enable community plugins, and enable Personal Gym Log.


## Usage


Copy `Example workout.md` into your vault and open it in Reading view. Change the date and folder to suit your workout. The plugin also renders its code block in Live Preview when the block is not being edited.


Select muscle groups, enter a session plan, choose an exercise, and fill in the set fields. Tap or click outside a field to save it. Use **+ Add set** for another blank row and **+ Add exercise** for another exercise with three blank rows.


Start another workout by copying the example into a new dated note. Each note keeps its own data. Keep one `gym-log` block per workout note.


## Privacy and data storage


The plugin does not make network requests, use analytics, or require an account or API key. It reads and changes the note containing the `gym-log` block through Obsidian's vault API. Your chosen vault sync service handles transmission between devices separately.


## Limits


- Changing the weight unit changes its label; existing numbers are not converted.
- Input fields save on change/blur, not on every keystroke. Leave the field and wait for **Saved** before closing the note.
- RPE is an input field, not a medical or training recommendation.
- Avoid editing the same workout simultaneously on two devices. Cross-device conflicts are handled by your sync service.
- This beta does not yet include delete/reorder buttons, workout-history charts, or a command to generate new dated workout notes.


## Development and verification


`main.js` is the readable source and the runtime entry point; no build step or external runtime dependencies are required. The only module imported is `obsidian`, supplied by the app.


Run `node --check main.js` and `node verify.cjs`. The verification uses a small mock of the Obsidian APIs to check field persistence, adding sets/exercises, preserving newer independent changes, and invalid input handling. It does not replace real desktop and iOS acceptance testing.


## License


MIT. See `LICENSE`.

