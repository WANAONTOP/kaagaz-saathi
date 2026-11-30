import { contentMeta, guides as curatedGuides, sources as curatedSources } from './content.mjs';

const words = (en, hi, ta, bn) => ({ en, hi, ta, bn });

export const language = {
  en: { name: 'English', locale: 'en-IN', ocr: 'eng' },
  hi: { name: 'हिन्दी', locale: 'hi-IN', ocr: 'hin' },
  ta: { name: 'தமிழ்', locale: 'ta-IN', ocr: 'tam' },
  bn: { name: 'বাংলা', locale: 'bn-IN', ocr: 'ben' }
};

// Every instruction, its official URL and the date that URL was last checked
// live in content/guidance.json and reach the browser through content.mjs.
export const sources = curatedSources;
export const guides = curatedGuides;
export { contentMeta };

export const services = {
  scholarship: {
    title: words('Scholarship correction', 'छात्रवृत्ति में सुधार', 'உதவித்தொகை திருத்தம்', 'বৃত্তির আবেদন সংশোধন'),
    subtitle: words('An application marked for correction', 'जिस आवेदन में सुधार माँगा गया है',
      'திருத்தம் கோரப்பட்ட விண்ணப்பம்', 'যে আবেদনে সংশোধন চাওয়া হয়েছে'),
    sample: words('My scholarship application says defective. What do I do?',
      'मेरे छात्रवृत्ति आवेदन में डिफेक्टिव लिखा है। अब क्या करूँ?',
      'என் உதவித்தொகை விண்ணப்பத்தில் திருத்தம் தேவை என்று உள்ளது. என்ன செய்ய வேண்டும்?',
      'আমার বৃত্তির আবেদনে সংশোধন চাওয়া হয়েছে। কী করব?')
  },
  pension: {
    title: words('Pension paperwork', 'पेंशन के दस्तावेज़', 'ஓய்வூதிய ஆவணங்கள்', 'পেনশনের কাগজপত্র'),
    subtitle: words('Get documents ready for an application', 'आवेदन के दस्तावेज़ तैयार करें',
      'விண்ணப்ப ஆவணங்களைத் தயாரிக்க', 'আবেদনের নথি প্রস্তুত করুন'),
    sample: words('What documents should I prepare for my old-age pension application?',
      'वृद्धजन पेंशन के लिए कौन से दस्तावेज़ तैयार करूँ?',
      'முதியோர் ஓய்வூதிய விண்ணப்பத்துக்கு என்ன ஆவணங்கள் தேவை?',
      'বার্ধক্য পেনশনের জন্য কী কাগজপত্র লাগবে?')
  },
  ration: {
    title: words('Ration after moving', 'जगह बदलने पर राशन', 'இடம் மாறியபின் ரேஷன்', 'জায়গা বদলানোর পর রেশন'),
    subtitle: words('Use ration services in another state', 'दूसरे राज्य में राशन सेवा लें',
      'வேறு மாநிலத்தில் ரேஷன் பெற', 'অন্য রাজ্যে রেশন পরিষেবা ব্যবহার করুন'),
    sample: words('I moved to another state for work. How can I get ration here?',
      'मैं काम के लिए दूसरे राज्य आया हूँ। यहाँ राशन कैसे मिलेगा?',
      'வேலைக்காக வேறு மாநிலத்துக்கு வந்துள்ளேன். இங்கே ரேஷன் எப்படிப் பெறுவது?',
      'কাজের জন্য অন্য রাজ্যে এসেছি। এখানে রেশন কীভাবে পাব?')
  }
};

export const prompts = {
  service: {
    text: words('Which public service is this about?', 'यह किस सरकारी सेवा के बारे में है?',
      'இது எந்த அரசுச் சேவை பற்றியது?', 'এটি কোন সরকারি পরিষেবা নিয়ে?'),
    choices: Object.fromEntries(Object.entries(services).map(([id, service]) => [id, service.title]))
  },
  scholarshipStatus: {
    text: words('What does the portal status say?', 'पोर्टल पर स्थिति क्या लिखी है?',
      'தளத்தில் நிலை என்ன என்று எழுதியிருக்கிறது?', 'পোর্টালে অবস্থা কী লেখা আছে?'),
    choices: {
      defective: words('Defective', 'डिफेक्टिव (Defective)', 'Defective', 'Defective'),
      rejected: words('Rejected', 'रिजेक्टेड (Rejected)', 'Rejected', 'Rejected'),
      unknown: words('I’m not sure', 'मुझे पता नहीं', 'எனக்குத் தெரியவில்லை', 'আমি নিশ্চিত নই')
    }
  },
  scholarship: {
    text: words('What does the correction remark ask you to change?', 'सुधार की टिप्पणी में क्या बदलने को कहा गया है?',
      'திருத்தக் குறிப்பில் எதை மாற்றச் சொல்லியிருக்கிறது?', 'সংশোধনের মন্তব্যে কী বদলাতে বলা হয়েছে?'),
    choices: {
      scheme: words('A field in the scheme form', 'योजना के फ़ॉर्म में कोई जानकारी', 'திட்டப் படிவத்தில் உள்ள தகவல்', 'প্রকল্পের ফর্মের তথ্য'),
      basic: words('My Basic Information', 'मेरी मूल जानकारी', 'என் அடிப்படைத் தகவல்', 'আমার মৌলিক তথ্য'),
      unknown: words('I’m not sure', 'मुझे पता नहीं', 'எனக்குத் தெரியவில்லை', 'আমি নিশ্চিত নই'),
      other: words('It shows a different status', 'कोई और स्थिति दिख रही है', 'வேறு நிலை காட்டுகிறது', 'অন্য অবস্থা দেখাচ্ছে')
    }
  },
  pension: {
    text: words('Which state is the pension application for?', 'पेंशन आवेदन किस राज्य के लिए है?',
      'எந்த மாநிலத்துக்கான ஓய்வூதிய விண்ணப்பம்?', 'পেনশনের আবেদনটি কোন রাজ্যের জন্য?'),
    choices: {
      bihar: words('Bihar', 'बिहार', 'பீகார்', 'বিহার'),
      other: words('Another state or territory', 'कोई दूसरा राज्य या केंद्रशासित प्रदेश', 'வேறு மாநிலம் அல்லது ஒன்றியப் பகுதி', 'অন্য রাজ্য বা কেন্দ্রশাসিত অঞ্চল'),
      unknown: words('I’m not sure', 'मुझे पता नहीं', 'எனக்குத் தெரியவில்லை', 'আমি নিশ্চিত নই')
    }
  },
  ration: {
    text: words('Do you already have an NFSA ration card, such as AAY or PHH?',
      'क्या आपके पास पहले से NFSA राशन कार्ड है, जैसे AAY या PHH?',
      'உங்களிடம் ஏற்கெனவே AAY அல்லது PHH போன்ற NFSA ரேஷன் அட்டை உள்ளதா?',
      'আপনার কি আগে থেকেই AAY বা PHH ধরনের NFSA রেশন কার্ড আছে?'),
    choices: {
      yes: words('Yes, I have one', 'हाँ, मेरे पास है', 'ஆம், உள்ளது', 'হ্যাঁ, আছে'),
      unknown: words('I’m not sure', 'मुझे पता नहीं', 'எனக்குத் தெரியவில்லை', 'আমি নিশ্চিত নই'),
      no: words('No', 'नहीं', 'இல்லை', 'না')
    }
  }
};

export const handoffs = {
  scholarshipStatus: {
    title: words('Check your exact application status', 'अपने आवेदन की सही स्थिति देखें',
      'விண்ணப்பத்தின் சரியான நிலையைப் பாருங்கள்', 'আবেদনের সঠিক অবস্থা দেখুন'),
    contact: '0120 6619540 · helpdesk[at]nsp[dot]gov[dot]in',
    detail: words('Sign in on the official portal to read the full remark. If there is no edit option or it shows a different status, contact the portal helpdesk.',
      'पूरी टिप्पणी पढ़ने के लिए आधिकारिक पोर्टल में साइन इन करें। अगर संपादन का विकल्प नहीं है या कोई दूसरी स्थिति दिख रही है, तो पोर्टल के सहायता केंद्र से संपर्क करें।',
      'முழுக் குறிப்பைப் படிக்க அதிகாரப்பூர்வத் தளத்தில் உள்நுழையுங்கள். திருத்தும் வசதி இல்லையெனில் அல்லது வேறு நிலை காட்டினால், தளத்தின் உதவி மையத்தைத் தொடர்புகொள்ளுங்கள்.',
      'সম্পূর্ণ মন্তব্য পড়তে সরকারি পোর্টালে লগ ইন করুন। সম্পাদনার বিকল্প না থাকলে বা অন্য অবস্থা দেখালে পোর্টালের সহায়তা কেন্দ্রে যোগাযোগ করুন।')
  },
  pensionStatus: {
    title: words('Check the status on Bihar’s official portal', 'बिहार के आधिकारिक पोर्टल पर स्थिति देखें',
      'பீகாரின் அதிகாரப்பூர்வத் தளத்தில் நிலையைப் பாருங்கள்', 'বিহারের সরকারি পোর্টালে অবস্থা দেখুন'),
    detail: words('Open the Bihar pension portal and use its application or beneficiary status option. Enter any requested reference details only on that official portal.',
      'बिहार पेंशन पोर्टल खोलकर आवेदन या लाभार्थी की स्थिति देखने का विकल्प चुनें। माँगी गई संदर्भ जानकारी उसी आधिकारिक पोर्टल पर दें।',
      'பீகார் ஓய்வூதியத் தளத்தைத் திறந்து விண்ணப்பம் அல்லது பயனாளர் நிலையைக் காணும் வசதியைப் பயன்படுத்துங்கள். கேட்கப்படும் விவரங்களை அந்த அதிகாரப்பூர்வத் தளத்தில் மட்டும் உள்ளிடுங்கள்.',
      'বিহারের পেনশন পোর্টাল খুলে আবেদন বা সুবিধাভোগীর অবস্থা দেখার বিকল্পটি বেছে নিন। চাওয়া তথ্য শুধু সেই সরকারি পোর্টালেই দিন।')
  },
  pensionElsewhere: {
    title: words('Find the pension rules for your state', 'अपने राज्य के पेंशन नियम देखें',
      'உங்கள் மாநிலத்தின் ஓய்வூதிய விதிகளைத் தேடுங்கள்', 'আপনার রাজ্যের পেনশনের নিয়ম দেখুন'),
    detail: words('Open myScheme and search for old-age pension with your state selected. Use the document list and application link for your own scheme.',
      'myScheme पर अपना राज्य चुनकर वृद्धावस्था पेंशन खोजें। अपनी योजना की दस्तावेज़ सूची और आवेदन लिंक देखें।',
      'myScheme தளத்தில் உங்கள் மாநிலத்தைத் தேர்ந்தெடுத்து முதியோர் ஓய்வூதியத்தைத் தேடுங்கள். உங்கள் திட்டத்தின் ஆவணப் பட்டியலையும் விண்ணப்ப இணைப்பையும் பாருங்கள்.',
      'myScheme-এ আপনার রাজ্য বেছে বার্ধক্য পেনশন খুঁজুন। আপনার প্রকল্পের নথির তালিকা ও আবেদনের লিঙ্ক দেখুন।')
  },
  rationOther: {
    title: words('Use your state’s ration service', 'अपने राज्य की राशन सेवा देखें',
      'உங்கள் மாநிலத்தின் ரேஷன் சேவையைப் பயன்படுத்துங்கள்', 'আপনার রাজ্যের রেশন পরিষেবা দেখুন'),
    detail: words('For a new card or a change to an existing card, choose your state or territory on the official NFSA list and open its ration-card service.',
      'नए कार्ड या मौजूदा कार्ड में बदलाव के लिए आधिकारिक NFSA सूची में अपना राज्य या केंद्रशासित प्रदेश चुनें और उसकी राशन कार्ड सेवा खोलें।',
      'புதிய அட்டைக்கு அல்லது பழைய அட்டையில் மாற்றம் செய்ய, அதிகாரப்பூர்வ NFSA பட்டியலில் உங்கள் மாநிலத்தைத் தேர்ந்தெடுத்து அதன் ரேஷன் அட்டை சேவையைத் திறக்கவும்.',
      'নতুন কার্ড বা পুরোনো কার্ড বদলাতে সরকারি NFSA তালিকা থেকে আপনার রাজ্য বেছে রেশন কার্ডের পরিষেবাটি খুলুন।')
  }
};

export const caseDetails = {
  'course-year': {
    guideId: 'scholarship-scheme',
    description: words(
      'The remark you shared mentions the course year.',
      'आपने जो टिप्पणी बताई उसमें कोर्स का वर्ष लिखा है।',
      'நீங்கள் பகிர்ந்த குறிப்பில் படிப்பின் ஆண்டு குறிப்பிடப்பட்டுள்ளது.',
      'আপনি যে মন্তব্যটি দিয়েছেন তাতে কোর্সের বর্ষের কথা আছে।'
    )
  }
};


export function chooseText(translations, selectedLanguage) {
  return translations[selectedLanguage] ?? translations.en;
}
