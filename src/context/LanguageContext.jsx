import React, { createContext, useContext, useEffect, useState } from 'react';
import { languageService } from '../services/languageService';

const DICT = {
  en: {
    'nav.home': 'Home',
    'nav.menu': 'Our Menu',
    'nav.location': 'Location',
    'nav.about': 'About',
    'nav.contact': 'Contact',
    'nav.reserve': 'Reserve a table',
    'hero.courseOf': 'Course',
    'hero.of': 'of',
    'hero.pairing': 'Pairing',
    'hero.pairingSub': 'Part of the eight-course tasting menu',
    'hero.wine': 'wine',
    'hero.winePairing': 'Wine pairing',
    'hero.orderDish': 'Order dish',
    'hero.bookTasting': 'Book the tasting menu',
    'hero.perGuest': 'per guest',
    'hero.hint': 'Scroll, drag or click any dish to spin the table',
    'home.featuredLabel': 'Featured Dishes',
    'home.featuredTitle': 'From the pass,',
    'home.featuredEm': 'tonight',
    'home.viewMenu': 'View full menu',
    'home.categoriesLabel': 'Menu Categories',
    'home.categoriesTitle': 'Choose your',
    'home.categoriesEm': 'course',
    'home.chefLabel': "Chef's Special",
    'home.chefQuote': '“If you only eat one thing tonight, make it this. It is the dish the whole kitchen is built around.”',
    'home.chefRec': "Chef's recommendation",
    'home.orderThisDish': 'Order this dish',
    'home.viewDetails': 'View details',
    'home.storyLabel': 'Our Story',
    'home.storyTitle1': 'One table.',
    'home.storyTitleEm': 'Eight Khmer courses.',
    'home.storyTitle2': 'No hurry.',
    'home.storyP1': 'YEAK brings royal and everyday Cambodian flavours to a single circular walnut table along Sisowath Quay. Chef Sophea Vann cooks with hand-pounded kroeung, fresh green Kampot peppercorns, palm sugar and wild Mekong river fish — honouring heritage recipes with quiet contemporary precision.',
    'home.storyP2': 'Every course is plated in warm stoneware to be shared across the table, spun smoothly toward whoever is next to taste it.',
    'home.pillar1Title': 'Heritage',
    'home.pillar1Desc': 'Hand-pounded kroeung, toasted rice and slow-simmered broths.',
    'home.pillar2Title': 'Provenance',
    'home.pillar2Desc': 'Kep blue crab, Mekong fish and single-estate Kampot pepper.',
    'home.pillar3Title': 'Fire & Bamboo',
    'home.pillar3Desc': 'Charcoal roasting, bamboo-steamed sticky rice and fresh herbs.',
    'home.resLabel': 'Reservations',
    'home.resTitle': 'Take a seat at',
    'home.resTitleEm': 'the table',
    'home.resLead': 'Tables are limited to twelve guests per evening. Reserve the eight-course tasting menu, with or without the wine pairing.',
    'home.factCourses': 'Courses',
    'home.factGuests': 'Guests nightly',
    'home.factExperience': 'Experience',
    'home.factHours': '3 hrs',
    'card.chefSpecial': "Chef's Special",
    'card.soldOut': 'Sold Out',
    'card.available': 'Available',
    'card.onlyLeft': 'Only',
    'card.left': 'left',
    'card.addToCart': 'Add to cart',
    'card.details': 'Details',
    'footer.brandDesc': "Modern Khmer fine dining served at a circular walnut table along Phnom Penh's riverside. Eight heritage courses, one evening, one table.",
    'footer.explore': 'Explore',
    'footer.hours': 'Opening Hours',
    'footer.visit': 'Visit & Contact',
    'footer.reserveLink': 'Reserve your table',
    'footer.allergy': 'Please inform us of any allergies when ordering',
    'shop.label': 'Our Menu',
    'shop.title': 'The',
    'shop.titleEm': 'menu',
    'shop.lead': 'Order for delivery or collection, or explore the dishes served at our evening table.',
    'cart.title': 'Your order',
    'cart.empty': 'Your order is empty',
    'cart.browse': 'Browse the menu',
    'cart.checkout': 'Proceed to checkout',
    'checkout.title': 'Checkout',
    'checkout.customerInfo': 'Customer information',
    'checkout.deliveryOrPickup': 'Delivery or collection',
    'checkout.paymentMethod': 'Payment method',
    'checkout.summary': 'Order summary',
    'checkout.placeOrder': 'Place order',
    'res.label': 'Evening Reservations',
    'res.title': 'Reserve',
    'res.titleEm': 'a table',
    'res.step1': '1 · Choose your dining zone',
    'res.step2': '2 · Date, party size & live seating availability',
    'res.step3': '3 · Guest details & dining experience',
    'res.submit': 'Request reservation',
    'reviews.label': 'Guest Tasting Notes',
    'reviews.title': 'Reviews & ratings',
    'reviews.write': 'Share your tasting note',
    'reviews.submit': 'Post review',
  },
  km: {
    'nav.home': 'ទំព័រដើម',
    'nav.menu': 'មុខម្ហូប',
    'nav.location': 'ទីតាំង',
    'nav.about': 'អំពីយើង',
    'nav.contact': 'ទំនាក់ទំនង',
    'nav.reserve': 'កក់តុអាហារ',
    'hero.courseOf': 'មុខទី',
    'hero.of': 'នៃ',
    'hero.pairing': 'ស្រាផ្គូផ្គង',
    'hero.pairingSub': 'ផ្នែកមួយនៃឈុតអាហារប្រណីត ៨ មុខ',
    'hero.wine': 'ស្រា',
    'hero.winePairing': 'ស្រាផ្គូផ្គង',
    'hero.orderDish': 'កុម្ម៉ង់ម្ហូប',
    'hero.bookTasting': 'កក់ឈុតភ្លក្សរសជាតិ',
    'hero.perGuest': 'ក្នុងមួយភ្ញៀវ',
    'hero.hint': 'រំកិល អូស ឬចុចលើចានណាមួយដើម្បីបង្វិលតុ',
    'home.featuredLabel': 'មុខម្ហូបពិសេស',
    'home.featuredTitle': 'ចម្អិនថ្មីៗ',
    'home.featuredEm': 'សម្រាប់រាត្រីនេះ',
    'home.viewMenu': 'មើលមុខម្ហូបទាំងអស់',
    'home.categoriesLabel': 'ប្រភេទមុខម្ហូប',
    'home.categoriesTitle': 'ជ្រើសរើស',
    'home.categoriesEm': 'ប្រភេទម្ហូប',
    'home.chefLabel': 'មុខម្ហូបពិសេសរបស់មេចុងភៅ',
    'home.chefQuote': '«ប្រសិនបើអ្នកជ្រើសរើសភ្លក្សតែមួយមុខនៅរាត្រីនេះ សូមជ្រើសរើសមុខម្ហូបនេះ។ វាជាព្រលឹងនៃផ្ទះបាយទាំងមូលរបស់យើង។»',
    'home.chefRec': 'ការណែនាំពីមេចុងភៅ',
    'home.orderThisDish': 'កុម្ម៉ង់មុខម្ហូបនេះ',
    'home.viewDetails': 'មើលព័ត៌មានលម្អិត',
    'home.storyLabel': 'រឿងរ៉ាវរបស់យើង',
    'home.storyTitle1': 'តុតែមួយ។',
    'home.storyTitleEm': 'ម្ហូបខ្មែរ ៨ មុខ។',
    'home.storyTitle2': 'ដោយស្ងប់ស្ងាត់។',
    'home.storyP1': 'ភោជនីយដ្ឋាន យក្ស (YEAK) នាំយករសជាតិម្ហូបរាជវាំង និងម្ហូបប្រពៃណីខ្មែរមកបម្រើលើតុឈើវ៉ាល់ណាត់រាងមូលដ៏ប្រណីតតាមបណ្ដោយមាត់ទន្លេស៊ីសុវត្ថិ។ មេចុងភៅ សុភា វណ្ណ ចម្អិនដោយគ្រឿងបុកផ្ទាល់ដៃ ម្រេចកំពតស្រស់ ស្ករត្នោត និងត្រីទន្លេមេគង្គធម្មជាតិ ដើម្បីថែរក្សាមរតករសជាតិខ្មែរដោយភាពផ្ចិតផ្ចង់សម័យថ្មី។',
    'home.storyP2': 'រាល់មុខម្ហូបត្រូវបានរៀបចំយ៉ាងប្រណីតក្នុងចានសេរ៉ាមិចកក់ក្ដៅ ដើម្បីចែករំលែកជុំវិញតុ និងបង្វិលយ៉ាងរលូនទៅកាន់ភ្ញៀវគ្រប់រូប។',
    'home.pillar1Title': 'មរតកប្រពៃណី',
    'home.pillar1Desc': 'គ្រឿងបុកផ្ទាល់ដៃ អង្ករលីង និងទឹកស៊ុបរម្ងាស់យ៉ាងល្អិតល្អន់។',
    'home.pillar2Title': 'ប្រភពគ្រឿងផ្សំ',
    'home.pillar2Desc': 'ក្តាមសមុទ្រកែប ត្រីទន្លេមេគង្គ និងម្រេចកំពតសុទ្ធ។',
    'home.pillar3Title': 'ភ្លើងធ្យូង និងបំពង់ឫស្សី',
    'home.pillar3Desc': 'អាំងលើភ្លើងធ្យូង ក្រឡានដុតបំពង់ឫស្សី និងបន្លែស្រស់ធម្មជាតិ។',
    'home.resLabel': 'ការកក់តុអាហារ',
    'home.resTitle': 'អញ្ជើញចូលរួម',
    'home.resTitleEm': 'តុអាហាររបស់យើង',
    'home.resLead': 'តុអាហារមានកំណត់ត្រឹម ១២ នាក់ប៉ុណ្ណោះក្នុងមួយរាត្រី។ សូមកក់ឈុតអាហារ ៨ មុខ ដោយមាន ឬគ្មានស្រាផ្គូផ្គង។',
    'home.factCourses': 'មុខម្ហូប',
    'home.factGuests': 'ភ្ញៀវក្នុងមួយរាត្រី',
    'home.factExperience': 'រយៈពេលទទួលទាន',
    'home.factHours': '៣ ម៉ោង',
    'card.chefSpecial': 'ពិសេសមេចុងភៅ',
    'card.soldOut': 'អស់ស្តុក',
    'card.available': 'មានបម្រើ',
    'card.onlyLeft': 'នៅសល់',
    'card.left': 'ចំណែក',
    'card.addToCart': 'ដាក់កន្ត្រក',
    'card.details': 'ព័ត៌មានលម្អិត',
    'footer.brandDesc': 'ភោជនីយដ្ឋានម្ហូបខ្មែរប្រណីតសម័យថ្មី បម្រើលើតុឈើវ៉ាល់ណាត់រាងមូលតាមមាត់ទន្លេភ្នំពេញ។ ម្ហូបប្រពៃណី ៨ មុខ រាត្រីតែមួយ តុតែមួយ។',
    'footer.explore': 'ស្វែងយល់',
    'footer.hours': 'ម៉ោងបើកបម្រើ',
    'footer.visit': 'ទីតាំង និងទំនាក់ទំនង',
    'footer.reserveLink': 'កក់តុរបស់អ្នក',
    'footer.allergy': 'សូមជម្រាបយើងខ្ញុំជាមុន ប្រសិនបើអ្នកមានអាឡែស៊ីជាមួយគ្រឿងផ្សំណាមួយ',
    'shop.label': 'មុខម្ហូបរបស់យើង',
    'shop.title': 'បញ្ជី',
    'shop.titleEm': 'មុខម្ហូប',
    'shop.lead': 'កុម្ម៉ង់សម្រាប់ការដឹកជញ្ជូន ឬមកទទួលផ្ទាល់ ឬស្វែងយល់ពីមុខម្ហូបខ្មែរប្រណីតរបស់យើង។',
    'cart.title': 'ការកុម្ម៉ង់របស់អ្នក',
    'cart.empty': 'មិនទាន់មានមុខម្ហូបក្នុងកន្ត្រកទេ',
    'cart.browse': 'មើលមុខម្ហូប',
    'cart.checkout': 'បន្តទៅការទូទាត់',
    'checkout.title': 'ទូទាត់ប្រាក់',
    'checkout.customerInfo': 'ព័ត៌មានភ្ញៀវ',
    'checkout.deliveryOrPickup': 'ការដឹកជញ្ជូន ឬមកទទួលផ្ទាល់',
    'checkout.paymentMethod': 'វិធីសាស្រ្តទូទាត់ប្រាក់',
    'checkout.summary': 'សង្ខេបការកុម្ម៉ង់',
    'checkout.placeOrder': 'បញ្ជាក់ការកុម្ម៉ង់',
    'res.label': 'ការកក់តុអាហារពេលល្ងាច',
    'res.title': 'កក់',
    'res.titleEm': 'តុអាហារ',
    'res.step1': '១ · ជ្រើសរើសបរិវេណទទួលទាន',
    'res.step2': '២ · កាលបរិច្ឆេទ ចំនួនភ្ញៀវ និងកៅអីទំនេរ',
    'res.step3': '៣ · ព័ត៌មានភ្ញៀវ និងបទពិសោធន៍អាហារ',
    'res.submit': 'ផ្ញើសំណើកក់តុ',
    'reviews.label': 'មតិយោបល់ភ្ញៀវ',
    'reviews.title': 'ការវាយតម្លៃ និងមតិភ្ញៀវ',
    'reviews.write': 'ចែករំលែកបទពិសោធន៍រសជាតិរបស់អ្នក',
    'reviews.submit': 'បញ្ជូនការវាយតម្លៃ',
  },
};

const CATEGORY_KM = {
  Starters: { name: 'អាហារសម្រន់', description: 'ញាំបុកផ្ទាល់ដៃ មីប្រពៃណី និងទឹកស៊ុបឈ្ងុយឆ្ងាញ់' },
  'Main Courses': { name: 'ម្ហូបគោល', description: 'សាច់គោឡុកឡាក់ម្រេចកំពត សាច់ជ្រូកអាំង និងសម្លប្រពៃណី' },
  Seafood: { name: 'គ្រឿងសមុទ្រ', description: 'អាម៉ុកត្រីទន្លេមេគង្គ និងក្តាមឆាម្រេចកំពត' },
  Desserts: { name: 'បង្អែម', description: 'ក្រឡានដុតបំពង់ឫស្សី ខ្ទិះដូង និងស្លឹកតយ' },
  Drinks: { name: 'ភេសជ្ជៈ', description: 'ស្រាក្រឡុកស្ករត្នោត ភេសជ្ជៈម្រេចកំពត និងស្រាពិសេស' },
};

const TAG_KM = {
  Seafood: 'គ្រឿងសមុទ្រ',
  'Gluten-free': 'គ្មានគ្លុយតែន',
  Vegan: 'បួសសុទ្ធ',
  Vegetarian: 'ម្ហូបបួស',
  Spicy: 'ហឹរ',
};

const DISH_KM = {
  'mee-kola-heritage-noodle-salad': {
    name: 'មីកូឡា បុរាណ',
    description: 'គុយទាវសរសៃតូចចំហុយ លាយជាមួយសណ្ដែកដីលីង បង្គាក្រៀម ស្វាយខ្ចី ពងទាស្ងោរ សណ្ដែកបណ្ដុះ ជីរអង្កាម និងទឹកអំពិលជូរផ្អែម។',
    ingredients: ['គុយទាវសរសៃតូច', 'សណ្ដែកដីលីង', 'ស្វាយខ្ចី', 'បង្គាក្រៀម', 'ពងទាស្ងោរ'],
  },
  'num-banh-chok-khmer-noodles': {
    name: 'នំបញ្ចុក សម្លខ្មែរ',
    description: 'នំបញ្ចុកសរសៃទន់ ស្រោចដោយទឹកសម្លប្រហើរគ្រឿងគល់ស្លឹកគ្រៃ និងរមៀត រោយត្រយូងចេក ត្រសក់ និងផ្កាស្នោស្រស់។',
    ingredients: ['នំបញ្ចុកស្រស់', 'គ្រឿងគល់ស្លឹកគ្រៃ', 'ត្រយូងចេក', 'សណ្ដែកបណ្ដុះ', 'ផ្កាស្នោ'],
  },
  'kuy-teav-phnom-penh-broth': {
    name: 'គុយទាវ ភ្នំពេញ',
    description: 'គុយទាវទឹកថ្លារម្ងាស់ពីឆ្អឹងជ្រូក និងមឹកក្រៀម ជាមួយសាច់ជ្រូកហាន់ស្ដើង ប្រហិតសាច់គោ បង្គាស្រស់ និងខ្ទឹមសបំពងឈ្ងុយ។',
    ingredients: ['សរសៃគុយទាវ', 'បង្គាស្រស់', 'សាច់ជ្រូកស្ដើង', 'ខ្ទឹមសបំពង', 'ក្រូចឆ្មារស្រស់'],
  },
  'samlor-korko-roasted-rice': {
    name: 'សម្លកកូរ អង្ករលីង',
    description: 'សម្លកកូរអង្ករលីង និងគ្រឿងបុកប្រពៃណី រម្ងាស់ជាមួយល្ពៅ ត្រប់ សណ្ដែកគួរ ត្រីឆ្អើរទន្លេមេគង្គ និងស្លឹកម្រុំ។',
    ingredients: ['ល្ពៅមាស', 'អង្ករលីង', 'ត្រីឆ្អើរ', 'សណ្ដែកគួរ', 'គល់ស្លឹកគ្រៃ'],
  },
  'amok-trey-coconut-kroeung': {
    name: 'អាម៉ុកត្រី ខ្ទិះដូង',
    description: 'សាច់ត្រីទន្លេមេគង្គទន់រលោង ចំហុយក្នុងខ្ទិះដូង និងគ្រឿងបុកពណ៌មាស លម្អដោយស្លឹកក្រូចសើចហាន់ល្អិត និងម្ទេសក្រហម។',
    ingredients: ['ត្រីទន្លេមេគង្គ', 'ខ្ទិះដូងស្រស់', 'គ្រឿងបុកពណ៌មាស', 'ស្លឹកក្រូចសើច', 'ម្ទេសក្រហម'],
  },
  'kdam-chaa-kampot-pepper-crab': {
    name: 'ក្តាមឆា ម្រេចកំពត',
    description: 'ក្តាមសមុទ្រកែបស្រស់ ឆាភ្លើងខ្លាំងជាមួយម្រេចកំពតខ្ចីទាំងចង្កោម ខ្ទឹមស ស្លឹកខ្ទឹម និងទឹកជ្រលក់ឈ្ងុយឆ្ងាញ់។',
    ingredients: ['ក្តាមសមុទ្រកែប', 'ម្រេចកំពតខ្ចី', 'ខ្ទឹមស', 'ស្លឹកខ្ទឹម', 'ជីរវ៉ាន់ស៊ុយ'],
  },
  'lok-lak-kampot-pepper-beef': {
    name: 'ឡុកឡាក់ សាច់គោម្រេចកំពត',
    description: 'សាច់គោសុទ្ធហាន់ដុំតូចៗ ឆាជាមួយម្រេចខ្មៅកំពត បម្រើជាមួយបាយសអង្ករផ្កាម្លិះ ពងមាន់ចៀន និងទឹកម្រេចក្រូចឆ្មារ។',
    ingredients: ['សាច់គោសុទ្ធ', 'ម្រេចខ្មៅកំពត', 'ពងមាន់ចៀន', 'បាយផ្កាម្លិះ', 'ទឹកម្រេចក្រូចឆ្មារ'],
  },
  'kralan-bamboo-sticky-rice': {
    name: 'ក្រឡាន ដុតបំពង់ឫស្សី',
    description: 'អង្ករដំណើបលាយសណ្ដែកខ្មៅ ស្ករត្នោត និងខ្ទិះដូងស្រស់ ដុតយឺតៗក្នុងបំពង់ឫស្សី បម្រើក្ដៅៗជាមួយស្លឹកតយ និងដូងកោស។',
    ingredients: ['អង្ករដំណើប', 'សណ្ដែកខ្មៅ', 'ខ្ទិះដូង', 'ស្ករត្នោត', 'ស្លឹកតយ'],
  },
  'bai-sach-chrouk-grilled-pork': {
    name: 'បាយសាច់ជ្រូក អាំងភ្លើងធ្យូង',
    description: 'សាច់ជ្រូកប្រឡាក់ស្ករត្នោត ខ្ទឹមស និងខ្ទិះដូង អាំងលើភ្លើងធ្យូង បម្រើលើបាយផ្កាម្លិះជាមួយជ្រក់ឆៃថាវ និងត្រសក់ស្រស់។',
    ingredients: ['សាច់ជ្រូកអាំង', 'បាយផ្កាម្លិះ', 'ជ្រក់ឆៃថាវ', 'ខ្ទឹមក្រហមបំពង', 'ត្រសក់ស្រស់'],
  },
  'bok-lahong-green-papaya': {
    name: 'បុកល្ហុង ប្រពៃណី',
    description: 'ល្ហុងខ្ចីស្រួយបុកផ្ទាល់ដៃជាមួយប៉េងប៉ោះ បង្គាក្រៀម សណ្ដែកដីលីង ទឹកក្រូចឆ្មារ និងម្ទេសស្រស់។',
    ingredients: ['ល្ហុងខ្ចី', 'បង្គាក្រៀម', 'ប៉េងប៉ោះ', 'សណ្ដែកដីលីង', 'ម្ទេសស្រស់'],
  },
  'smoked-palm-sugar-old-fashioned': {
    name: 'ស្រាក្រឡុក ស្ករត្នោតផ្សែងឈើ',
    description: 'ស្រាប៊ឺប៊ុនលាយជាមួយស្ករត្នោតកំពង់ស្ពឺ និងសំបកក្រូចអាំង រម្ងាស់ដោយផ្សែងឈើផ្លែប៉ោមឈ្ងុយប្រណីត។',
    ingredients: ['ប៊ឺប៊ុន', 'ស្ករត្នោត', 'សំបកក្រូច', 'ផ្សែងឈើ'],
  },
  'kampot-pepper-lime-spritz': {
    name: 'ភេសជ្ជៈ ម្រេចកំពត និងក្រូចឆ្មារ',
    description: 'ភេសជ្ជៈផ្កាអែលឌឺផ្លៅវើ លាយទឹកក្រូចឆ្មារស្រស់ ម្រេចកំពតបុកតិចៗ និងស្រាពពុះស្រាលស្រទន់។',
    ingredients: ['ផ្កាអែលឌឺផ្លៅវើ', 'ក្រូចឆ្មារស្រស់', 'ម្រេចកំពត', 'ស្រាពពុះ'],
  },
};

const LanguageContext = createContext({
  lang: 'en',
  isKhmer: false,
  toggleLanguage: () => {},
  setLang: () => {},
  t: (k) => DICT.en[k] || k,
  translateDish: (d) => d,
  translateCategory: (c) => c,
  translateTag: (tag) => tag,
});

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => languageService.getLanguage());

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
  }, [lang]);

  const setLang = (next) => {
    const clean = languageService.setLanguage(next);
    setLangState(clean);
  };

  const toggleLanguage = () => setLang(lang === 'en' ? 'km' : 'en');
  const t = (key) => DICT[lang]?.[key] || DICT.en[key] || key;

  const translateCategory = (cat) => {
    if (lang !== 'km' || !cat) return cat;
    const key = typeof cat === 'string' ? cat : cat.name;
    const hit = CATEGORY_KM[key];
    if (typeof cat === 'string') return hit?.name || cat;
    return hit ? { ...cat, name: hit.name, description: hit.description } : cat;
  };

  const translateTag = (tag) => (lang === 'km' ? TAG_KM[tag] || tag : tag);

  const translateDish = (dish) => {
    if (lang !== 'km' || !dish) return dish;
    const hit = DISH_KM[dish.slug];
    return {
      ...dish,
      name: hit?.name || dish.nameKh || dish.name,
      description: hit?.description || dish.description,
      shortDescription: hit?.description || dish.shortDescription,
      ingredients: hit?.ingredients || dish.ingredients,
      categoryLabel: CATEGORY_KM[dish.category]?.name || dish.category,
    };
  };

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isKhmer: lang === 'km',
        setLang,
        toggleLanguage,
        t,
        translateDish,
        translateCategory,
        translateTag,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useLanguage = () => useContext(LanguageContext);
