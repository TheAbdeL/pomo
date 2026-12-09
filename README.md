# Pomo: Tomato Timer

A Pomodoro timer drawn as the wind-up tomato kitchen timer that gave the technique its name. Plain HTML, CSS and JavaScript: no framework, no build step, no internet needed.

![Tomato Timer during a focus session](assets/screenshot.png)

## Features

- Focus, short break and long break, with a long break after every 4 focus sessions
- A dial you drag (or move with the arrow keys) to set the time
- Tasks that count the focus sessions spent on them
- Today's sessions and the last 7 days
- Adjustable lengths, automatic start, bell on or off
- Light and dark colours, phone and desktop layouts
- Timer that survives a page reload

## Run it

1. Download the project: **Code > Download ZIP**, then extract it, or clone it with Git.
2. Double-click `index.html`.

There is nothing to install. Press Space to start or pause.

## Your data

Tasks and history are saved in your browser with `localStorage`. Nothing is sent anywhere. Clearing the browser's site data erases them, and another browser starts empty.

## How it works

- **Time:** the app stores the moment the session ends and compares it with the clock, so it stays accurate even if the computer sleeps or the browser slows the tab.
- **Structure:** `timer.js` holds the rules and never touches the page. `app.js` handles clicks, then saves and redraws.
- **Dial:** each mark is placed with `sin(angle)` and narrowed with `cos(angle)`, which makes a flat drawing look round.
- **Bell:** generated with the Web Audio API, so there is no sound file.

## Files

| File | Role |
| --- | --- |
| `index.html` | Structure of the page and the tomato drawing |
| `style.css` | Colours, layout, dark mode, small screens |
| `js/timer.js` | The Pomodoro rules |
| `js/app.js` | Buttons, drawing, sound, saved data |
| `tests/timer.test.js` | Automatic checks of the rules |
| `assets/` | Font, icon and screenshot |

## Tests

With Node.js 18 or newer:

```
node --test
```

## Credits

Font: [Jost](https://github.com/indestructible-type/Jost), under the SIL Open Font License (`assets/jost-LICENSE.txt`).
