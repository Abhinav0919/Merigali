import { photos } from './photos.js';

/* First data for a new, empty database. After that, edit everything in the admin panel. */
const G = 'Travel guides, 2025–26', D = 'Our first Meerut list', S = 'Approved rates, February 2023';
const rows = (keys, list) => list.map(v => Object.fromEntries(keys.map((k, i) => [k, v[i] ?? null])));

export const seed = {
  cities: rows(['id', 'name', 'intro', 'fare_title', 'fare_note', 'shop_title', 'lat', 'lng', 'rate_low', 'rate_high'], [
    ['meerut', 'Meerut', 'The 1857 uprising began here. The city also makes cricket bats and brass band instruments, and in winter everyone buys gajak.',
      'Meerut auto fares by route', 'We are still checking Meerut fares with drivers. Paid something else? Tell us below.', 'Meerut’s gajak shops and bakeries', 28.9789, 77.6756, 12, 17],
    ['lucknow', 'Lucknow', 'The Nawabs of Awadh left it the Imambaras, chikan embroidery and the galouti kebab.',
      'Auto fares from Charbagh', 'These are the rates approved in February 2023. Drivers may ask for more today.', 'Old food shops of Lucknow', 26.8311, 80.9243, 11, 18],
    ['jaipur', 'Jaipur', 'Sawai Jai Singh laid the city out on a grid in 1727. The walled part still has its bazaars, and Amer Fort is 11 km up the road.',
      'Jaipur auto fares to bargain from', 'Fares come from travel guides. Drivers often quote more to visitors.', 'Jaipur’s kachori, ghewar and lassi shops', 26.9207, 75.7866, 16, 28],
    ['delhi', 'Delhi', 'Eat a jalebi in Dariba from a shop open since 1884, then take the metro to a tower begun in 1199. One afternoon is enough for both.', 'Delhi auto fares by the meter', '₹30 for the first 1.5 km, then ₹11 a km, and a quarter more from 11 pm to 5 am. Many drivers will not use the meter and ask for up to twice this.', 'Old Delhi food shops, one open since 1884', 28.643, 77.2195, 13, 25],
    ['varanasi', 'Varanasi', 'The Ganga turns north here, so all the ghats face the sunrise. The lanes behind them are too narrow for an auto, so you walk the last part.', 'Autos from Varanasi Junction', 'Nobody uses a meter here. Agree on the price before you sit. New visitors are often asked for ₹400.', 'Banaras kachori, chaat and lassi shops', 25.327, 82.9866, 25, 40]]),

  fares: rows(['city', 'start', 'finish', 'km', 'full_fare', 'seat_fare', 'source'], [
    ['meerut', 'Begumpul', 'Tejgarhi', 5, '₹60–70', null, D], ['meerut', 'Railway Station', 'Bus Stand', 3, '₹40–50', null, D], ['meerut', 'Shastri Nagar', 'Tejgarhi', null, null, '₹5–10', D],
    ['lucknow', 'Charbagh', 'Hazratganj', null, '₹34', '₹12', S], ['lucknow', 'Charbagh', 'Alambagh', null, '₹36', '₹12', S], ['lucknow', 'Charbagh', 'Nishatganj', null, '₹62', '₹21', S],
    ['lucknow', 'Charbagh', 'Munshi Pulia', null, '₹118', '₹40', S], ['lucknow', 'Charbagh', 'PGI', null, '₹123', '₹41', S], ['lucknow', 'Charbagh', 'Chinhat', null, '₹154', '₹52', S],
    ['jaipur', 'Railway Station', 'Hawa Mahal', 4.1, '₹80–120', null, G], ['jaipur', 'Sindhi Camp', 'Hawa Mahal', 3, '₹50–80', null, G], ['jaipur', 'Railway Station', 'MI Road', null, '₹80–120', null, G], ['jaipur', 'Hawa Mahal', 'Amer Fort', 11, '₹150–200', null, G],
    ['delhi', 'New Delhi Station', 'Red Fort', 4, '₹60', null, 'Government meter rate, January 2023, distance estimated'],
    ['delhi', 'New Delhi Station', 'Karol Bagh', 4, '₹60', null, 'Government meter rate, January 2023, distance estimated'],
    ['delhi', 'New Delhi Station', 'India Gate', 5, '₹70', null, 'Government meter rate, January 2023, distance estimated'],
    ['delhi', 'New Delhi Station', 'Humayun’s Tomb', 8, '₹100', null, 'Government meter rate, January 2023, distance estimated'],
    ['delhi', 'New Delhi Station', 'Lotus Temple', 13, '₹155', null, 'Government meter rate, January 2023, distance estimated'],
    ['delhi', 'New Delhi Station', 'Qutub Minar', 16, '₹190', null, 'Government meter rate, January 2023, distance estimated'],
    ['varanasi', 'Varanasi Junction', 'Godowlia', null, '₹150–200', '₹30–50', 'Travel guides, 2026'],
    ['varanasi', 'Varanasi Junction', 'Assi Ghat', null, '₹150–250', null, 'Travel guides, 2026'],
    ['varanasi', 'Varanasi Junction', 'Lanka', null, '₹180–220', null, 'Travel guides, 2026'],
    ['varanasi', 'Varanasi Junction', 'Sarnath', null, '₹200–350', null, 'Travel guides, 2026'],
    ['varanasi', 'Assi Ghat', 'Godowlia', null, '₹60–100', null, 'Travel guides, 2026'],
    ['varanasi', 'Lanka', 'Assi Ghat', null, '₹50', '₹20', 'Travel guides, 2026']]),

  shops: rows(['city', 'name', 'hindi', 'since', 'what', 'area'], [
    ['meerut', 'Ram Chandra Sahai', 'राम चन्द्र सहाय', 1904, 'Gajak and revdi, in jaggery and sugar', 'Abu Lane, Sadar'], ['meerut', 'Gokul Revdi', 'गोकुल रेवड़ी', null, 'Revdi and other til sweets', 'Budhana Gate'], ['meerut', 'Jay Bakers', 'जय बेकर्स', null, 'Neighbourhood bakery', 'Shastri Nagar'], ['meerut', 'Bengal Sweets', 'बंगाल स्वीट्स', null, 'Sweets and bakery items near the crossing', 'Tejgarhi'],
    ['lucknow', 'Tunday Kababi', 'टुंडे कबाबी', 1905, 'Galouti kebab with paratha. The Chowk shop is the original', 'Chowk and Aminabad'], ['lucknow', 'Prakash Kulfi', 'प्रकाश की कुल्फी', 1956, 'Kulfi served over falooda', 'Aminabad'], ['lucknow', 'Ram Asrey', 'राम आसरे', 1805, 'Malai paan, a folded sheet of cream with dry fruit inside', 'Chowk'], ['lucknow', 'Royal Cafe', 'रॉयल कैफ़े', null, 'Basket chaat in a fried potato bowl', 'Hazratganj'],
    ['jaipur', 'Laxmi Mishthan Bhandar', 'लक्ष्मी मिष्ठान्न भण्डार', 1727, 'Ghewar and Rajasthani thali. Ask for it as LMB', 'Johari Bazaar'], ['jaipur', 'Rawat Mishthan Bhandar', 'रावत मिष्ठान्न भण्डार', null, 'Pyaaz kachori and mawa kachori', 'Station Road'], ['jaipur', 'Lassiwala', 'लस्सीवाला', 1944, 'Lassi in a clay kulhad. Several shops copy the name, look for 1944 on the board', 'MI Road'],
    ['delhi', 'Old Famous Jalebi Wala', 'पुराना मशहूर जलेबी वाला', 1884, 'Thick jalebis fried in desi ghee, with rabri if you ask', 'Dariba corner, Chandni Chowk'],
    ['delhi', 'Chaina Ram', 'चैना राम', 1901, 'Karachi halwa, soft and chewy', 'Fatehpuri, Chandni Chowk'],
    ['delhi', 'Karim’s', 'करीम्स', 1913, 'Mutton korma and kebabs, started by a cook from the Mughal royal kitchen', 'Gali Kababian, Jama Masjid'],
    ['delhi', 'Natraj Dahi Bhalla', 'नटराज दही भल्ला', 1940, 'A tiny counter that sells only two things, dahi bhalla and aloo tikki', 'Chandni Chowk'],
    ['varanasi', 'Ram Bhandar', 'राम भंडार', 1887, 'Kachori sabzi and jalebi. Go early', 'Thatheri Bazar'],
    ['varanasi', 'Blue Lassi', 'ब्लू लस्सी', null, 'Over 80 kinds of lassi. A Korean traveller named it after its blue walls', 'Kachori Gali'],
    ['varanasi', 'Deena Chat Bhandar', 'दीना चाट भंडार', null, 'Tamatar chaat. It began in the 1960s as a basket carried through the bazaar', 'Luxa Road'],
    ['varanasi', 'Kashi Chat Bhandar', 'काशी चाट भंडार', null, 'Aloo tikki and tamatar chaat, for more than 60 years', 'Godowlia']]),

  places: rows(['city', 'name', 'about', 'lat', 'lng', 'minutes', 'opens', 'closes', 'photo', 'shut'], [
    ['meerut', 'Ghanta Ghar', 'The red clock gate between the City station and the old market, built in 1913–14.', 28.9788, 77.6985, 20, 0, 24, 'ghanta-ghar'],
    ['meerut', 'Shaheed Smarak', 'The memorial to the people of 1857, with a museum in the park.', 28.9885, 77.6995, 45, 10, 17, 'shaheed-smarak'],
    ['meerut', 'Augharnath Mandir', 'Shiva temple in the cantonment, also called Kali Paltan Mandir and tied to 1857.', 28.9967, 77.6911, 40, 6, 21, 'augharnath'],
    ['meerut', 'St John’s Church', 'Built from 1819, one of the oldest churches in north India.', 29.0126, 77.7089, 30, 9, 17, 'st-johns'],
    ['meerut', 'Sardhana Church', 'Begum Samru’s church, about 20 km from the city.', 29.1476, 77.6165, 60, 9, 17, 'sardhana'],
    ['meerut', 'Hastinapur', 'Jain temples and Mahabharat sites, outside the city.', 29.1658, 78.0068, 120, 7, 18, 'hastinapur'],
    ['lucknow', 'Bara Imambara', 'Asaf-ud-Daula’s great hall, with the bhool bhulaiya maze upstairs.', 26.8696, 80.9135, 75, 7, 18, 'bara-imambara'],
    ['lucknow', 'Rumi Darwaza', 'A 60-foot gateway from 1784, on the road between the two Imambaras.', 26.8712, 80.9122, 15, 0, 24, 'rumi-darwaza'],
    ['lucknow', 'Chhota Imambara', 'Gold dome, mirrors and chandeliers in Hussainabad.', 26.8736, 80.9043, 40, 7, 18, 'chhota-imambara'],
    ['lucknow', 'The Residency', 'The British compound besieged in 1857. Cannon marks are still on the walls.', 26.8616, 80.9257, 45, 10, 17, 'residency'],
    ['lucknow', 'Hazratganj', 'The old shopping street. Lucknow calls the evening walk ganjing.', 26.8475, 80.9432, 45, 11, 22, 'hazratganj'],
    ['jaipur', 'Hawa Mahal', 'Built in 1799 with 953 small windows. The best view is from the cafes across the road.', 26.9239, 75.8268, 40, 9, 17, 'hawa-mahal'],
    ['jaipur', 'Jantar Mantar', 'Sawai Jai Singh’s stone observatory. The biggest sundial is 27 metres tall.', 26.9247, 75.8245, 45, 9, 16.5, 'jantar-mantar'],
    ['jaipur', 'City Palace', 'Courtyards and museum in the middle of the old city.', 26.9262, 75.8238, 60, 9.5, 17, 'city-palace'],
    ['jaipur', 'Amer Fort', 'The hill fort outside the city, above Maota lake.', 26.986, 75.85, 120, 8, 17.5, 'amer-fort'],
    ['jaipur', 'Albert Hall Museum', 'The state museum in Ram Niwas garden, lit up after dark.', 26.9116, 75.8195, 45, 9, 17, 'albert-hall'],
    ['jaipur', 'Nahargarh Fort', 'The ridge above the old city. Sunset is the usual time to go.', 26.94, 75.8165, 60, 10, 17.5, 'nahargarh'],
    ['delhi', 'Red Fort', 'Shah Jahan’s fort. On 15 August the Prime Minister raises the flag from its wall. It used to shut on Mondays, and guides still disagree, so check first.', 28.6562, 77.241, 75, 9.5, 16.5, null, null],
    ['delhi', 'Jama Masjid', 'Climb the south minaret for the roofs of Old Delhi. Visitors wait outside during prayers, around noon.', 28.6507, 77.2334, 40, 7, 18.5, null, null],
    ['delhi', 'India Gate', 'The arch for soldiers of the First World War. Delhi comes here at night to walk and eat ice cream.', 28.6129, 77.2295, 30, 0, 24, null, null],
    ['delhi', 'Humayun’s Tomb', 'A garden tomb older than the Taj Mahal, and one of the ideas behind it.', 28.5933, 77.2507, 60, 7, 17.5, null, null],
    ['delhi', 'Lotus Temple', 'A Bahá’í house of worship shaped like a lotus. Nobody speaks inside. Entry is free.', 28.5535, 77.2588, 45, 9, 17, null, '1'],
    ['delhi', 'Qutub Minar', 'A 73-metre tower begun in 1199. It leans about 65 cm. The iron pillar beside it has hardly rusted.', 28.5245, 77.1855, 60, 7, 17, null, null],
    ['varanasi', 'Dashashwamedh Ghat', 'The evening Ganga aarti happens here, near 6 pm in winter and 7 pm in summer. Come an hour early for a seat on the steps.', 25.3072, 83.0103, 60, 0, 24, null, null],
    ['varanasi', 'Kashi Vishwanath', 'The Shiva temple the old city grew around. Phones stay outside in a locker. Early morning is the calmest.', 25.3109, 83.0107, 90, 4, 23, null, null],
    ['varanasi', 'Assi Ghat', 'The last big ghat to the south. It has its own aarti at sunrise, and tea stalls that open before it.', 25.289, 83.0067, 45, 0, 24, null, null],
    ['varanasi', 'Sarnath', 'The Buddha gave his first sermon here. The museum has the four lions from our currency notes, but shuts on Fridays.', 25.3811, 83.0245, 90, 6, 17, null, null],
    ['varanasi', 'Ramnagar Fort', 'The Maharaja’s fort across the river, with a museum of old cars and palanquins.', 25.2691, 83.0249, 60, 10, 17, null, null],
    ['varanasi', 'New Vishwanath Temple', 'The tall white temple inside BHU. It shuts for an hour at noon.', 25.2655, 82.9887, 30, 4, 21, null, null]]),

  stays: rows(['city', 'name', 'kind', 'area', 'note'], [
    ['meerut', 'Hotel Harmony Inn', 'Hotel', 'Garh Road, opposite Nai Sadak', 'In the city, on the Tejgarhi side.'], ['meerut', 'Hotel Crystal Palace', 'Hotel', 'Boundary Road, Civil Lines', 'Central, close to Begumpul.'],
    ['meerut', 'Spree Hotel', 'Hotel', 'Delhi Road, Rithani', 'On the road to Delhi.'], ['meerut', 'Godwin Hotel', 'Hotel', 'NH-58, near Subharti University', 'On the highway, outside the city.'], ['meerut', 'Bravura Gold Resort', 'Resort', 'Delhi–Roorkee bypass, Partapur', 'Used a lot for weddings.'],
    ['lucknow', 'Clarks Avadh', 'Hotel', 'Mahatma Gandhi Marg', 'Between Hazratganj and the Residency.'], ['lucknow', 'Shelter Hotel', 'Budget', 'Charbagh', 'Near the railway and metro stations.'], ['lucknow', 'Regenta Central', 'Hotel', 'Hazratganj', 'In the shopping district.'], ['lucknow', 'Taj Mahal Lucknow', 'Hotel', 'Gomti Nagar', 'The luxury choice, away from the old city.'],
    ['jaipur', 'Hotel Pearl Palace', 'Budget', 'Near Ajmer Road', 'Rooftop restaurant. Also has dorm beds.'], ['jaipur', 'Pearl Palace Heritage', 'Heritage', 'Gopalbari', 'A small guest house, down the road from the station.'], ['jaipur', 'Hotel Arya Niwas', 'Hotel', 'Off Sansar Chandra Road', 'An old haveli with a lawn.'], ['jaipur', 'Alsisar Haveli', 'Heritage', 'Sansar Chandra Road', 'A heritage hotel near the old city.'],
    ['delhi', 'Zostel Delhi', 'Hostel', 'Paharganj', 'Dorm beds, near New Delhi station.'],
    ['delhi', 'Bloomrooms', 'Hotel', 'Near New Delhi Railway Station', 'Handy for an early train.'],
    ['delhi', 'Haveli Dharampura', 'Heritage', 'Chandni Chowk', 'A restored haveli from 1887, five minutes from Jama Masjid.'],
    ['delhi', 'Maidens Hotel', 'Heritage', 'Civil Lines', 'A colonial hotel, 200 metres from the metro.'],
    ['delhi', 'The Imperial', 'Hotel', 'Janpath', 'The luxury choice, open since the 1930s.'],
    ['varanasi', 'Ganpati Guest House', 'Budget', 'Meer Ghat', 'On the river, 5 minutes on foot from Kashi Vishwanath.'],
    ['varanasi', 'BrijRama Palace', 'Heritage', 'Darbhanga Ghat', 'An old riverside palace. The luxury choice on the ghats.'],
    ['varanasi', 'Hotel Surya', 'Hotel', 'Varuna Bridge, Cantonment', 'Quieter, away from the ghats.'],
    ['varanasi', 'Taj Ganges', 'Hotel', 'Nadesar', 'Close to Varanasi Junction.']]),

  foods: rows(['city', 'name', 'slot', 'shop', 'area', 'note'], [
    ['meerut', 'Chole bhature', 'morning', null, 'Abu Lane', 'The usual Meerut breakfast out.'], ['meerut', 'Gajak and revdi', 'afternoon', 'Ram Chandra Sahai', 'Abu Lane, Sadar', 'Freshest in winter.'], ['meerut', 'Chaat', 'evening', null, 'Sadar Bazaar', 'The market fills up after sunset.'], ['meerut', 'Seekh kebab', 'night', null, 'The old city', 'Stalls near the old markets open in the evening.'],
    ['lucknow', 'Nihari and kulcha', 'morning', 'Raheem’s', 'Chowk', 'It cooks overnight and is sold from early morning.'], ['lucknow', 'Basket chaat', 'afternoon', 'Royal Cafe', 'Hazratganj', 'One basket is enough for two people.'], ['lucknow', 'Malai paan', 'evening', 'Ram Asrey', 'Chowk', 'A sweet, with no betel leaf in it.'], ['lucknow', 'Galouti kebab', 'night', 'Tunday Kababi', 'Aminabad', 'Finish with Prakash Kulfi next door.'],
    ['jaipur', 'Pyaaz kachori', 'morning', 'Rawat Mishthan Bhandar', 'Station Road', 'A short walk from Sindhi Camp.'], ['jaipur', 'Lassi in a kulhad', 'afternoon', 'Lassiwala', 'MI Road', 'Often sold out by 3 or 4 pm.'], ['jaipur', 'Paneer ghewar', 'evening', 'Laxmi Mishthan Bhandar', 'Johari Bazaar', 'Special around Teej.'], ['jaipur', 'Dal baati churma', 'night', null, 'MI Road and the old city', 'Eaten with the churma crushed in by hand.'],
    ['delhi', 'Stuffed paranthas', 'morning', null, 'Gali Paranthe Wali, Chandni Chowk', 'They are deep fried, so one is a meal.'],
    ['delhi', 'Dahi bhalla', 'afternoon', 'Natraj Dahi Bhalla', 'Chandni Chowk', 'You eat standing up. The queue moves fast.'],
    ['delhi', 'Jalebi with rabri', 'evening', 'Old Famous Jalebi Wala', 'Dariba corner, Chandni Chowk', 'Two pieces are plenty. They are thick.'],
    ['delhi', 'Mutton korma', 'night', 'Karim’s', 'Gali Kababian, Jama Masjid', 'Go in through the small lane opposite Jama Masjid.'],
    ['varanasi', 'Kachori sabzi', 'morning', 'Ram Bhandar', 'Thatheri Bazar', 'In winter also look for malaiyo, a sweet made of milk foam.'],
    ['varanasi', 'Fruit lassi', 'afternoon', 'Blue Lassi', 'Kachori Gali', 'It comes in a clay cup, and you eat it with a spoon.'],
    ['varanasi', 'Tamatar chaat', 'evening', 'Kashi Chat Bhandar', 'Godowlia', 'Mashed tomato, ghee and spices. Eat it after the aarti.'],
    ['varanasi', 'Banarasi paan', 'night', null, 'Godowlia and Lanka', 'This one does have a betel leaf in it.']]),

  markets: rows(['city', 'name', 'known_for', 'closed', 'sure', 'note'], [
    ['meerut', 'Abu Lane', 'Clothes, sweets, chole bhature', '1', 1, 'Opens on Mondays before Diwali'], ['meerut', 'Central Market', 'Daily shopping, Shastri Nagar', '1', 1],
    ['lucknow', 'Aminabad', 'Chikan, footwear, kebabs', '4', 1], ['lucknow', 'Hazratganj', 'Showrooms and cafes', '0', 0, 'Only the small shops close'], ['lucknow', 'Chowk', 'Chikan and zardozi', '4', 0, 'Some shops close on Sunday instead'],
    ['jaipur', 'Johari Bazaar', 'Jewellery and sarees', '0', 0, 'Many shops stay open'], ['jaipur', 'Tripolia Bazaar', 'Lac bangles', '0', 1], ['jaipur', 'Bapu Bazaar', 'Mojri, quilts, souvenirs', '2', 0, 'Guides disagree, so ask first'], ['jaipur', 'Kishanpole Bazaar', 'Textiles', '0', 1],
    ['delhi', 'Sarojini Nagar', 'Cheap clothes, hard bargaining', '1', 1, 'A few street stalls stay open'],
    ['delhi', 'Lajpat Nagar', 'Suits, fabric and mehndi', '1', 1],
    ['delhi', 'Karol Bagh', 'Wedding clothes, phones', '1', 0, 'Some shops shut on Tuesday, some never'],
    ['delhi', 'Chandni Chowk', 'Lehengas, spices, silver, wires', '0', 0, 'Food shops stay open'],
    ['varanasi', 'Godowlia', 'Sarees and everything else', '2', 0, 'Many shops open all week'],
    ['varanasi', 'Vishwanath Gali', 'Rudraksha, bangles, wooden toys', '2', 0, 'Shops near the temple often stay open'],
    ['varanasi', 'Thatheri Bazaar', 'Brass and copper, sold by weight', null, 0]]),

  events: rows(['city', 'name', 'month', 'when_text', 'about'], [
    ['meerut', 'Nauchandi Mela', 3, 'Opens after Holi. In 2026 the main fair began on 13 May.', 'A month of stalls, rides and food at Nauchandi ground.'], ['meerut', 'Kranti Diwas', 5, '10 May', 'The day the 1857 uprising began here.'], ['meerut', 'Kanwar Yatra', 7, 'Sawan, July or August', 'Roads are diverted. Check before you travel.'], ['meerut', 'Hastinapur Kartik mela', 11, 'Kartik Purnima', 'Pilgrims gather at Hastinapur.'],
    ['lucknow', 'Bada Mangal', 5, 'Tuesdays of Jyeshtha, May to June', 'Free food stalls all over the city.'], ['lucknow', 'Mango season', 6, 'June and July', 'Dasheri from the orchards of Malihabad.'], ['lucknow', 'Lucknow Mahotsav', 11, 'Usually November or December. Dates change.', 'Music, crafts and Awadhi food.'],
    ['jaipur', 'Kite festival', 1, '14 January', 'Makar Sankranti. The kite flying is from rooftops, all day.'], ['jaipur', 'Literature Festival', 1, 'January', 'Five days of talks by Indian and foreign writers.'], ['jaipur', 'Gangaur', 3, 'March or April', 'A royal procession through the old city.'], ['jaipur', 'Teej', 8, 'Sawan, July or August', 'The Teej Mata procession through the old city.'],
    ['delhi', 'Republic Day parade', 1, '26 January', 'Tanks, tableaux and jets over Kartavya Path.'],
    ['delhi', 'Surajkund Mela', 2, 'February', 'A crafts fair just outside the city, in Faridabad.'],
    ['delhi', 'Independence Day', 8, '15 August', 'The Prime Minister speaks from the Red Fort. Kites fill the sky over Old Delhi.'],
    ['delhi', 'Phool Walon Ki Sair', 10, 'September or October. Dates change.', 'Mehrauli carries flower fans to both a dargah and a temple.'],
    ['varanasi', 'Ramnagar ki Ramlila', 9, 'About a month, ending around Dussehra', 'The whole of Ramnagar is the stage, and the crowd walks from scene to scene.'],
    ['varanasi', 'Ganga Mahotsav', 11, 'The days before Dev Deepawali', 'Classical music and dance by the river.'],
    ['varanasi', 'Dev Deepawali', 11, 'Kartik Purnima. In 2026 it was on 24 November.', 'Every ghat is lit with clay lamps. Book a boat and a room months ahead.']]),

  contacts: rows(['city', 'name', 'phone', 'note'], [
    ['all', 'Any emergency', '112', 'Police, fire and ambulance'], ['all', 'Ambulance', '108', 'Free'], ['all', 'Women’s helpline', '181', 'Day and night'], ['all', 'Railway help', '139', 'Trains and stations'], ['all', 'Child in trouble', '1098', 'Childline'], ['all', 'Online fraud', '1930', 'Call at once'],
    ['meerut', 'PL Sharma District Hospital', '0121-2404850', 'Near Ghanta Ghar'], ['meerut', 'LLRM Medical College', '0121-2763647', 'Garh Road'],
    ['lucknow', 'KGMU Trauma Centre', null, 'Chowk'], ['lucknow', 'Balrampur Hospital', null, 'Qaiserbagh'], ['jaipur', 'SMS Hospital', null, 'JLN Marg'],
    ['delhi', 'AIIMS Emergency', '011-26594405', 'Ansari Nagar'],
    ['delhi', 'Lok Nayak Hospital', '011-23232400', 'Delhi Gate, near Old Delhi'],
    ['delhi', 'Dr Ram Manohar Lohia Hospital', '011-23365525', 'Near Connaught Place'],
    ['varanasi', 'Sir Sunderlal Hospital, BHU', '0542-2368547', 'Lanka'],
    ['varanasi', 'Shiv Prasad Gupt Hospital', '0542-2214723', 'Kabir Chaura']])
};
export const credit = p => ({ photo_by: p.by, photo_licence: p.licence, photo_link: 'https://commons.wikimedia.org/wiki/File:' + p.file.replaceAll(' ', '_') });
export const photoOf = {}; // which photo belongs to which place
for (const place of seed.places) {
  if (!place.photo) continue; // no photo chosen for it yet
  photoOf[place.city + place.name] = place.photo;
  const p = photos[place.photo];
  if (p.ready) Object.assign(place, credit(p));
  else place.photo = null;
}
