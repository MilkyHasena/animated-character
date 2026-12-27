// Words whose spelling doesn't show how they sound. Write each one the way it sounds and say() will move the
// mouth to match, e.g. colonel: 'kernel'. Keys are lower case. Add names or Amharic words the same way.
export const SOUNDS_LIKE: Record<string, string> = {
  // very common words
  the: 'thuh', a: 'uh', to: 'too', do: 'doo', who: 'hoo', you: 'yoo', your: 'yor', "you're": 'yor', are: 'ar', was: 'wuz',
  were: 'wer', of: 'uv', have: 'hav', give: 'ghiv', get: 'ghet', live: 'liv', said: 'sed', says: 'sez', there: 'thair',
  their: 'thair', "they're": 'thair', where: 'wair', what: 'wut', does: 'duz', "don't": 'doant', "won't": 'woant', i: 'ie',
  "i'm": 'ime', "i'll": 'ile', "i've": 'ive', "we'll": 'weel', our: 'ouer', how: 'hou', now: 'nou', because: 'becuz', any: 'enny', many: 'menny',
  could: 'cood', would: 'wood', should: 'shood', been: 'bin', again: 'agen', today: 'tooday', together: 'tookether',
  some: 'sum', something: 'sumthing', nothing: 'nuthing', come: 'kum', done: 'dun', love: 'luv', sure: 'shoor',
  only: 'oanly', work: 'wurk', word: 'wurd', world: 'wurld', learn: 'lurn', buy: 'bie', watch: 'woch', sometimes: 'sumtimes',
  // people and everyday things
  girl: 'ghirl', people: 'peepul', friend: 'frend', mother: 'muther', brother: 'bruther', other: 'uther', another: 'anuther',
  woman: 'wooman', women: 'wimmen', water: 'wawter', school: 'skool', money: 'munny', eye: 'ie', eyes: 'ize', river: 'rivver',
  son: 'sun', aunt: 'ant', doctor: 'docter', heart: 'hart', monkey: 'munkey',
  soup: 'soop', sugar: 'shooker', clothes: 'cloaz', wind: 'winned', earth: 'urth', mountain: 'mountin', village: 'villij', office: 'offiss',
  evening: 'eevning', cow: 'cou', wow: 'wou', house: 'houss', color: 'culler', colour: 'culler', country: 'kuntry', language: 'langwij',
  // lesson words
  bye: 'bie', goodbye: 'goodbie', great: 'grate', answer: 'anser', listen: 'lissen', laugh: 'laf', enough: 'enuf',
  busy: 'bizzy', young: 'yung', touch: 'tuch', hour: 'ouer', island: 'iland', month: 'munth', monday: 'munday',
  beautiful: 'byootiful', shoe: 'shoo', shoes: 'shooz', welcome: 'welkum', hola: 'ola',
  // numbers
  one: 'wun', once: 'wuns', two: 'too', eight: 'ate',
  0: 'zeero', 1: 'wun', 2: 'too', 3: 'three', 4: 'for', 5: 'five', 6: 'six', 7: 'sevven', 8: 'ate', 9: 'nine',
};
