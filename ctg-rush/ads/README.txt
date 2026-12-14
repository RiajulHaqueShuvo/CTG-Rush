HOW TO PUT POSTERS ON THE BILLBOARDS (CTG Rush)
================================================

1. Make the poster picture.
   - Shape: wide, about 2.2 : 1 (best size: 1024 x 460 pixels).
   - Type: .jpg or .png. Keep each file small (under 300 KB) so the game loads fast.

2. Put the picture in this "ads" folder.
   Example: ads/bornoayan.jpg

3. Open ads/ads.json and list the posters:

   {
     "posters": [
       { "image": "ads/bornoayan.jpg", "name": "Bornoayan" },
       { "image": "ads/shop2.jpg",     "name": "Shop 2" }
     ]
   }

   - Every billboard in the city gets one of these posters, taking turns
     (1st board poster 1, 2nd board poster 2, 3rd board poster 1, ...).
   - Both sides of each board show the poster. At night the posters light up.
   - If the list is empty, the game shows its own built-in posters.
   - If a file name is wrong, that board shows a built-in poster instead (check the spelling).

4. Push to GitHub. The live site shows the new posters after a refresh (Ctrl + F5).

Only use pictures you own or have permission to use (your own brand, or a
company that agreed to advertise). Do not use other brands' logos without permission.
