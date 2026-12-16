// The posters on the roadside billboards of CNG Run.
// To add a poster:
//   1. Put the picture in this folder (cng-run/ads/). Best size: 1280 x 720 (wide), jpg, under 200 KB. Small letters only, no spaces: my-brand.jpg
//   2. Add one line below:  {img: 'ads/my-brand.jpg'},
//   3. Raise the number on "ads/ads.js?v=" in cng-run/index.html, so browsers load the new list.
// The billboards use the posters one after another. A line with "title" is a text poster (no picture needed).
window.CNG_ADS = [
  {title: 'আপনার ব্র্যান্ড এখানে', sub: 'YOUR BRAND HERE', bg: '#0d47a1', bg2: '#00acc1'},
  {img: '../ctg-rush/og.jpg'},
  {title: 'Bornoayan Games', sub: 'Chattogram-er nijer game', bg: '#b71c1c', bg2: '#ff8f00'},
];
