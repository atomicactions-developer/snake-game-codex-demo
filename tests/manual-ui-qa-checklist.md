# Manual UI QA Checklist

Run app first (any static server), then execute the checks below.

## A. Startup and Mode Selection

1. Open the app.
Expected: Mode selector is visible and clickable; no overlay blocks clicks.

2. Verify mode selector shows both buttons.
Expected: `Single Player` and `2 Players` buttons are visible.

3. Verify 2P setup fields exist before starting 2P.
Expected: nickname inputs for Player 1 and Player 2 plus shortcut hint text are visible.

## B. Single Player Flow

4. Click `Single Player`.
Expected: game starts, mode badge shows `Single Player`, single score visible, 2P score hidden.

5. Keyboard controls in single.
Expected: arrows and WASD both steer snake; immediate reverse is blocked.

6. Single actions.
Expected: `Pause`, `Boost x2`, and `Restart` are visible and work.

7. Boost UI.
Expected: on `B` or `Boost x2`, status changes to `Active`, then `Cooldown`, then `Ready`.

8. End game and switch mode from single.
Expected: `End game / Mode select` returns to selector immediately.

## C. Two Player Setup and Display

9. Enter custom names and click `2 Players`.
Expected: 2P starts; score labels use entered names.

10. Verify controls hint and legend in 2P.
Expected: controls legend says P1 arrows / P2 WASD; color legend shows both names with distinct swatches.

11. Verify 2P action buttons.
Expected: `Restart 2P` and `End game / Mode select` visible; single-only buttons hidden.

## D. Two Player Gameplay Rules

12. P1 controls only.
Expected: arrow keys move P1 snake; WASD should not steer P1.

13. P2 controls only.
Expected: WASD moves P2 snake; arrow keys should not steer P2.

14. Reverse prevention in 2P.
Expected: each player cannot instantly reverse direction.

15. Per-player scoring.
Expected: only the snake that eats food gains point and length.

16. Collision outcomes.
Expected:
- self collision loses for that player
- head into other body/head loses for attacker
- same-cell head-to-head is draw

17. Win target.
Expected: first to 10 points ends game immediately with winner overlay.

18. Draw overlay.
Expected: draw cases show `Draw`.

## E. End-State and Navigation

19. From winner/draw overlay, click `Play again`.
Expected: restarts current mode (single or 2P).

20. From winner/draw overlay, click `Back to mode select`.
Expected: returns to mode selector.

21. In 2P, click `Restart 2P`.
Expected: game resets but keeps current nicknames.

22. Mode switching sanity.
Expected: repeatedly switching between single and 2P does not break controls or labels.

