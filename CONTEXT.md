# Animated character

Two mascots for a language-learning app that react to the learner and speak words aloud.

## Language

**Character**:
One of the two mascots, the man or the woman. Both can do everything the other can.
_Avoid_: Avatar

**Reaction**:
A one-off animation the app asks for, such as correct, wave or dance, after which the character returns to rest.
_Avoid_: Gesture, state

**Motion**:
The keyframes behind a reaction or a stretch of speech: which part is where at which moment.
_Avoid_: Timeline, animation data

**Rest**:
The pose a character has when nothing is playing. Every reaction starts and ends there.

**Idle**:
The quiet, endless motion of a character that isn't reacting: breathing, blinking, glancing.

**Mouth shape**:
One position of the lips shared by all sounds that look alike when spoken, such as M, B and P.
_Avoid_: Viseme, lip state

**Lip sync**:
Showing the mouth shapes of a text in step with the audio of that text.
_Avoid_: Talking (that is the older random mouth movement)

**Sounds-like spelling**:
A word rewritten the way it is pronounced, for words whose normal spelling is misleading.
