// The list of games on the hub page (index.html).
// To add a new game (then raise the ?v= number on games.js in index.html so browsers load the new list):
//   1. Make a folder next to "ctg-rush" (for example "rickshaw-race") with its own index.html.
//   2. Add one entry below. "img" is a picture inside that folder (1200x630 looks best); leave it out to show the emoji.
//   3. status: 'live' = playable, 'new' = playable with a NEW badge, 'soon' = shown greyed out, not clickable.
window.GAMES = [
  {
    id: 'ctg-rush',
    title: 'CTG Rush',
    bn: 'সিটিজি রাশ',
    desc: 'Open-world 3D city game set in Chattogram. Drive cars, buses, boats and planes, take jobs, earn taka.',
    path: 'ctg-rush/',
    img: 'ctg-rush/og.jpg',
    emoji: '🚗',
    tags: ['3D', 'Open world', 'Driving'],
    status: 'live',
  },
  {
    id: 'cng-run',
    title: 'CNG Run',
    bn: 'সিএনজি রান',
    desc: 'Drive a CNG on real Chattogram roads: GEC, New Market, Agrabad, the Port, Patenga beach and the Airport. Bargain fares, dodge BRTC buses, escape the police and angry crowds, jump over road blocks, use the booster, chase the chandabaj and build your own CNG fleet.',
    path: 'cng-run/',
    img: 'cng-run/og.jpg?v=3',
    emoji: '🛺',
    tags: ['3D', 'Driving', 'Business'],
    status: 'new',
  },
  {
    id: 'next-game',
    title: 'Next game',
    bn: 'নতুন গেম আসছে',
    desc: 'A new small game is being made. Check back soon!',
    path: '',
    emoji: '🎮',
    tags: ['Coming soon'],
    status: 'soon',
  },
];
