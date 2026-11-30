# Expandable button sets

`ExpandableButtonsSet` displays a group of toolbar buttons while keeping
buttons whose definitions have `visible: false` behind an ellipsis button.
Buttons are supplied through the component's `defaultButtons` prop. A button
can also be exposed through the `button` slot, which receives the button
definition, its current `visible` state, and a `collapse` callback.

The set behaves as follows:

| Action                                              | Result                                                                                                                                                           |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Click the `...` button                              | Expands the set. The expanded state expires after five seconds.                                                                                                  |
| Click a button while the set is expanded            | Collapses the set. If the button was not visible by default, it remains visible after collapsing. Its normal click action is also run.                           |
| Ctrl-click the `...` button                         | Expands the set without an expiration timer.                                                                                                                     |
| Click the close button in a persistent expanded set | Collapses the set.                                                                                                                                               |
| Ctrl-click any button                               | Sets that button's `visible` value to `false`, collapses the set, and prevents the button's normal click action. This also works for buttons visible by default. |

The component emits `expanded-change` whenever the expanded state changes.
When a button selected from the expanded set is kept visible after collapsing,
it emits `visible-buttons-change` with the names of those buttons.
