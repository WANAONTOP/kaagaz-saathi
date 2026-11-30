const words = (en, hi, ta, bn) => ({ en, hi, ta, bn });
const step = (title, instructions, source) => ({ title, instructions, source });

export const language = {
  en: { name: 'English', locale: 'en-IN', ocr: 'eng' },
  hi: { name: 'हिन्दी', locale: 'hi-IN', ocr: 'hin' },
  ta: { name: 'தமிழ்', locale: 'ta-IN', ocr: 'tam' },
  bn: { name: 'বাংলা', locale: 'bn-IN', ocr: 'ben' }
};

export const sources = {
  nspDates: {
    title: words('Check dates for your scholarship', 'अपनी छात्रवृत्ति की तारीखें देखें',
      'உங்கள் உதவித்தொகைக்கான தேதிகளைப் பாருங்கள்', 'আপনার বৃত্তির তারিখ দেখুন'),
    url: 'https://scholarships.gov.in/All-Scholarships'
  },
  nsp: {
    title: words('National Scholarship Portal · Student FAQs, question 8',
      'राष्ट्रीय छात्रवृत्ति पोर्टल · छात्र FAQ, प्रश्न 8',
      'தேசிய உதவித்தொகை தளம் · மாணவர் கேள்விகள், கேள்வி 8',
      'জাতীয় বৃত্তি পোর্টাল · শিক্ষার্থীদের প্রশ্ন, প্রশ্ন ৮'),
    url: 'https://scholarships.gov.in/public/faq/schemeguidelines/studentFAQs'
  },
  nsphelp: {
    title: words('National Scholarship Portal · Helpdesk', 'राष्ट्रीय छात्रवृत्ति पोर्टल · सहायता',
      'தேசிய உதவித்தொகை தளம் · உதவி மையம்', 'জাতীয় বৃত্তি পোর্টাল · সহায়তা কেন্দ্র'),
    url: 'https://scholarships.gov.in/nsphelpdesk'
  },
  bihar: {
    title: words('Government of Bihar · Old-age pension registration',
      'बिहार सरकार · वृद्धजन पेंशन पंजीकरण',
      'பீகார் அரசு · முதியோர் ஓய்வூதியப் பதிவு',
      'বিহার সরকার · বার্ধক্য পেনশন নিবন্ধন'),
    url: 'https://www.sspmis.bihar.gov.in/RegisterNewBeneficiary.action'
  },
  biharStatus: {
    title: words('Government of Bihar · Pension application status',
      'बिहार सरकार · पेंशन आवेदन की स्थिति',
      'பீகார் அரசு · ஓய்வூதிய விண்ணப்ப நிலை', 'বিহার সরকার · পেনশন আবেদনের অবস্থা'),
    url: 'https://www.sspmis.bihar.gov.in/'
  },
  myscheme: {
    title: words('Government of India · myScheme', 'भारत सरकार · myScheme',
      'இந்திய அரசு · myScheme', 'ভারত সরকার · myScheme'),
    url: 'https://www.myscheme.gov.in/'
  },
  onorc: {
    title: words('Food and Public Distribution · Ration portability FAQ',
      'खाद्य और सार्वजनिक वितरण विभाग · राशन पोर्टेबिलिटी FAQ',
      'உணவு மற்றும் பொது விநியோகத் துறை · ரேஷன் அட்டை இடமாற்றக் கேள்விகள்',
      'খাদ্য ও গণবণ্টন বিভাগ · রেশন বহনযোগ্যতার প্রশ্নোত্তর'),
    url: 'https://dfpd.gov.in/faqs/en'
  },
  meraRation: {
    title: words('National Food Security Portal · Mera Ration 2.0',
      'राष्ट्रीय खाद्य सुरक्षा पोर्टल · मेरा राशन 2.0',
      'தேசிய உணவுப் பாதுகாப்புத் தளம் · மேரா ரேஷன் 2.0',
      'জাতীয় খাদ্য সুরক্ষা পোর্টাল · মেরা রেশন ২.০'),
    url: 'https://nfsa.gov.in/doc/FAQ_for_Mera_Ration_2.pdf'
  },
  nfsaPortals: {
    title: words('National Food Security Portal · State and UT portals',
      'राष्ट्रीय खाद्य सुरक्षा पोर्टल · राज्य और केंद्रशासित प्रदेश',
      'தேசிய உணவுப் பாதுகாப்புத் தளம் · மாநிலத் தளங்கள்',
      'জাতীয় খাদ্য সুরক্ষা পোর্টাল · রাজ্য ও কেন্দ্রশাসিত অঞ্চলের পোর্টাল'),
    url: 'https://nfsa.gov.in/portal/ration_card_state_portals_aa'
  }
};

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

export const guides = {
  'scholarship-remark': {
    topic: 'scholarship',
    summary: words('The exact correction depends on the remark in your application.',
      'सही सुधार आपके आवेदन में लिखी टिप्पणी पर निर्भर है।',
      'செய்ய வேண்டிய திருத்தம் உங்கள் விண்ணப்பக் குறிப்பைப் பொறுத்தது.',
      'কী সংশোধন করতে হবে তা আবেদনের মন্তব্যের ওপর নির্ভর করে।'),
    steps: [step(
      words('Read the correction remark', 'सुधार की टिप्पणी पढ़ें', 'திருத்தக் குறிப்பைப் படியுங்கள்', 'সংশোধনের মন্তব্য পড়ুন'),
      words('Open your application in the official National Scholarship Portal. Find the correction remark, then come back and tell Kaagaz Saathi what it asks you to change.',
        'राष्ट्रीय छात्रवृत्ति पोर्टल पर अपना आवेदन खोलें। सुधार की टिप्पणी देखें, फिर कागज़ साथी को बताएं कि उसमें क्या बदलने को कहा है।',
        'அதிகாரப்பூர்வ தேசிய உதவித்தொகைத் தளத்தில் விண்ணப்பத்தைத் திறந்து குறிப்பைப் பாருங்கள். எதை மாற்றச் சொல்கிறது என்பதை மீண்டும் இங்கே சொல்லுங்கள்.',
        'জাতীয় বৃত্তি পোর্টালে আবেদনটি খুলুন। সংশোধনের মন্তব্যটি দেখে এখানে ফিরে বলুন কী বদলাতে বলা হয়েছে।'),
      'nsp'
    )]
  },
  'scholarship-scheme': {
    topic: 'scholarship',
    summary: words('The remark asks for a correction in your scheme application form.',
      'टिप्पणी में योजना के आवेदन फ़ॉर्म में सुधार माँगा गया है।',
      'திட்ட விண்ணப்பப் படிவத்தில் ஒரு திருத்தம் கோரப்பட்டுள்ளது.',
      'মন্তব্যে প্রকল্পের আবেদন ফর্মে সংশোধন চাওয়া হয়েছে।'),
    steps: [step(
      words('Open the form for editing', 'सुधार के लिए फ़ॉर्म खोलें', 'திருத்தப் படிவத்தைத் திறக்கவும்', 'সংশোধনের জন্য ফর্ম খুলুন'),
      words('On the National Scholarship Portal, open My Applications. Choose Proceed on the affected application, then select Fill/Edit Application Form.',
        'राष्ट्रीय छात्रवृत्ति पोर्टल में My Applications खोलें। उस आवेदन पर Proceed चुनें, फिर Fill/Edit Application Form खोलें।',
        'தேசிய உதவித்தொகைத் தளத்தில் My Applications திறக்கவும். சம்பந்தப்பட்ட விண்ணப்பத்தின் Proceed பொத்தானைத் தேர்ந்தெடுத்து Fill/Edit Application Form திறக்கவும்.',
        'জাতীয় বৃত্তি পোর্টালে My Applications খুলুন। সংশ্লিষ্ট আবেদনে Proceed বেছে নিয়ে Fill/Edit Application Form খুলুন।'),
      'nsp'
    ), step(
      words('Make the requested correction and submit', 'माँगा गया सुधार करके आवेदन जमा करें',
        'கோரிய திருத்தத்தைச் செய்து சமர்ப்பிக்கவும்', 'চাওয়া সংশোধন করে আবেদন জমা দিন'),
      words('Update the field named in the remark. Review the change and submit the corrected application through the official portal.',
        'टिप्पणी में बताए गए फ़ील्ड को सुधारें। बदलाव देखकर आधिकारिक पोर्टल पर संशोधित आवेदन जमा करें।',
        'குறிப்பில் குறிப்பிடப்பட்ட புலத்தை மாற்றுங்கள். மாற்றத்தைச் சரிபார்த்து, அதிகாரப்பூர்வத் தளத்தில் திருத்திய விண்ணப்பத்தைச் சமர்ப்பிக்கவும்.',
        'মন্তব্যে যে ঘরটির কথা বলা হয়েছে সেটি সংশোধন করুন। বদলটি দেখে সরকারি পোর্টালে আবেদন জমা দিন।'),
      'nsp'
    )]
  },
  'scholarship-basic': {
    topic: 'scholarship',
    summary: words('Basic Information corrections have separate conditions on the portal.',
      'पोर्टल पर मूल जानकारी में सुधार की अलग शर्तें हैं।',
      'அடிப்படைத் தகவல் திருத்தத்துக்குத் தளத்தில் தனி நிபந்தனைகள் உள்ளன.',
      'পোর্টালে মৌলিক তথ্য সংশোধনের আলাদা শর্ত আছে।'),
    steps: [step(
      words('Check the Basic Information instructions', 'मूल जानकारी के निर्देश देखें',
        'அடிப்படைத் தகவலுக்கான வழிமுறையைப் பாருங்கள்', 'মৌলিক তথ্যের নির্দেশনা দেখুন'),
      words('Read the Basic Information branch of question 8 in the official Student FAQs. If you have several active applications or editing is locked, ask the portal helpdesk before choosing Withdraw. Withdrawing a fresh application is irreversible.',
        'आधिकारिक Student FAQs के प्रश्न 8 में Basic Information वाला भाग पढ़ें। कई आवेदन सक्रिय हैं या संपादन बंद है तो Withdraw चुनने से पहले पोर्टल के सहायता केंद्र से पूछें। नया आवेदन वापस लेने के बाद उसे बहाल नहीं कर सकते।',
        'அதிகாரப்பூர்வ மாணவர் கேள்விகளில் கேள்வி 8-இன் Basic Information பகுதியைப் படியுங்கள். பல விண்ணப்பங்கள் செயலில் இருந்தால் அல்லது திருத்த முடியாவிட்டால் Withdraw என்பதைத் தேர்வுசெய்யும் முன் உதவி மையத்தை அணுகுங்கள். புதிய விண்ணப்பத்தைத் திரும்பப் பெற்றால் அதை மீட்டெடுக்க முடியாது.',
        'সরকারি Student FAQs-এর ৮ নম্বর প্রশ্নে Basic Information অংশটি পড়ুন। একাধিক সক্রিয় আবেদন থাকলে বা সম্পাদনা বন্ধ থাকলে Withdraw বেছে নেওয়ার আগে পোর্টালের সহায়তা কেন্দ্রে জিজ্ঞেস করুন। নতুন আবেদন প্রত্যাহার করলে সেটি আর ফেরানো যায় না।'),
      'nsp'
    )]
  },
  'pension-prepare': {
    topic: 'pension',
    summary: words('This checklist is for Bihar’s Mukhyamantri Vriddhjan Pension Yojana.',
      'यह सूची बिहार की मुख्यमंत्री वृद्धजन पेंशन योजना के लिए है।',
      'இந்தப் பட்டியல் பீகாரின் முதலமைச்சர் முதியோர் ஓய்வூதியத் திட்டத்திற்கானது.',
      'এই তালিকাটি বিহারের মুখ্যমন্ত্রী বার্ধক্য পেনশন যোজনার জন্য।'),
    steps: [step(
      words('Compare your documents with the official form', 'आधिकारिक फ़ॉर्म से अपने दस्तावेज़ मिलाएँ',
        'அதிகாரப்பூர்வப் படிவத்துடன் ஆவணங்களைச் சரிபார்க்கவும்', 'সরকারি ফর্মের সঙ্গে আপনার নথি মিলিয়ে দেখুন'),
      words('Bihar’s registration form lists Aadhaar, bank passbook, voter ID and a photo. Check what you already have and use the official form to confirm the latest requirements.',
        'बिहार के पंजीकरण फ़ॉर्म में आधार, बैंक पासबुक, मतदाता पहचान पत्र और फ़ोटो की सूची है। देखें कि आपके पास क्या है और ताज़ा ज़रूरतें आधिकारिक फ़ॉर्म से मिलाएँ।',
        'பீகார் பதிவுப் படிவத்தில் ஆதார், வங்கிக் கணக்குப் புத்தகம், வாக்காளர் அட்டை மற்றும் புகைப்படம் பட்டியலிடப்பட்டுள்ளன. எவை உங்களிடம் உள்ளன என்று பார்த்து தற்போதைய தேவைகளை அதிகாரப்பூர்வப் படிவத்தில் உறுதிசெய்யுங்கள்.',
        'বিহারের নিবন্ধন ফর্মে আধার, ব্যাংক পাসবই, ভোটার পরিচয়পত্র ও ছবি তালিকাভুক্ত আছে। আপনার কাছে কী আছে দেখুন এবং বর্তমান প্রয়োজনীয়তা সরকারি ফর্মে মিলিয়ে নিন।'),
      'bihar'
    ), step(
      words('Open Bihar’s official application', 'बिहार का आधिकारिक आवेदन खोलें',
        'பீகாரின் அதிகாரப்பூர்வ விண்ணப்பத்தைத் திறக்கவும்', 'বিহারের সরকারি আবেদন খুলুন'),
      words('When your documents are ready, review the official registration form and complete the application there if it applies to you.',
        'दस्तावेज़ तैयार होने पर आधिकारिक पंजीकरण फ़ॉर्म देखें और योजना आप पर लागू हो तो वहीं आवेदन पूरा करें।',
        'ஆவணங்கள் தயாரானதும் அதிகாரப்பூர்வப் பதிவுப் படிவத்தைப் பாருங்கள். திட்டம் உங்களுக்குப் பொருந்தினால் அங்கேயே விண்ணப்பத்தைப் பூர்த்தி செய்யுங்கள்.',
        'নথি প্রস্তুত হলে সরকারি নিবন্ধন ফর্মটি দেখুন। প্রকল্পটি আপনার ক্ষেত্রে প্রযোজ্য হলে সেখানেই আবেদন সম্পূর্ণ করুন।'),
      'bihar'
    )]
  },
  'ration-existing': {
    topic: 'ration',
    summary: words('One Nation One Ration Card lets eligible NFSA households use their existing card across states.',
      'वन नेशन वन राशन कार्ड से पात्र NFSA परिवार मौजूदा कार्ड दूसरे राज्यों में भी इस्तेमाल कर सकते हैं।',
      'ஒரே நாடு ஒரே ரேஷன் அட்டை மூலம் தகுதியுள்ள NFSA குடும்பங்கள் உள்ள அட்டையை வேறு மாநிலங்களிலும் பயன்படுத்தலாம்.',
      'এক দেশ এক রেশন কার্ডের মাধ্যমে যোগ্য NFSA পরিবার বর্তমান কার্ড অন্য রাজ্যেও ব্যবহার করতে পারে।'),
    steps: [step(
      words('Find an enabled Fair Price Shop', 'सुविधा वाली उचित मूल्य दुकान खोजें',
        'இந்த வசதி உள்ள நியாய விலைக் கடையைக் கண்டறியுங்கள்', 'সুবিধাযুক্ত ন্যায্যমূল্যের দোকান খুঁজুন'),
      words('Use the official Mera Ration 2.0 guide to find a nearby Fair Price Shop. Check whether the shop supports ePoS and interstate ration portability.',
        'पास की उचित मूल्य दुकान खोजने के लिए आधिकारिक मेरा राशन 2.0 गाइड देखें। दुकान पर ePoS और दूसरे राज्य के कार्ड की सुविधा की पुष्टि करें।',
        'அருகிலுள்ள நியாய விலைக் கடையைக் கண்டறிய அதிகாரப்பூர்வ மேரா ரேஷன் 2.0 வழிகாட்டியைப் பயன்படுத்துங்கள். அங்கு ePoS வசதியும் மாநிலங்களுக்கு இடையிலான ரேஷன் வசதியும் உள்ளதா என்று கேளுங்கள்.',
        'কাছের ন্যায্যমূল্যের দোকান খুঁজতে সরকারি মেরা রেশন ২.০ নির্দেশিকা ব্যবহার করুন। দোকানে ePoS ও আন্তঃরাজ্য রেশনের সুবিধা আছে কি না দেখে নিন।'),
      'meraRation'
    ), step(
      words('Ask to use your existing NFSA card', 'मौजूदा NFSA कार्ड इस्तेमाल करने को कहें',
        'உள்ள NFSA அட்டையைப் பயன்படுத்தக் கேளுங்கள்', 'বর্তমান NFSA কার্ড ব্যবহার করতে বলুন'),
      words('At the enabled shop, ask to use your home-state NFSA card under One Nation One Ration Card. Follow the shop’s official authentication process.',
        'सुविधा वाली दुकान पर वन नेशन वन राशन कार्ड के तहत अपने गृह राज्य का NFSA कार्ड इस्तेमाल करने को कहें। दुकान की आधिकारिक सत्यापन प्रक्रिया का पालन करें।',
        'இந்த வசதி உள்ள கடையில், ஒரே நாடு ஒரே ரேஷன் அட்டை திட்டத்தின் கீழ் சொந்த மாநில NFSA அட்டையைப் பயன்படுத்தக் கேளுங்கள். கடையின் அதிகாரப்பூர்வ சரிபார்ப்பு முறையைப் பின்பற்றுங்கள்.',
        'সুবিধাযুক্ত দোকানে এক দেশ এক রেশন কার্ডের অধীনে নিজের রাজ্যের NFSA কার্ড ব্যবহার করতে বলুন। দোকানের সরকারি যাচাইকরণ পদ্ধতি অনুসরণ করুন।'),
      'onorc'
    )]
  },
  'ration-check': {
    topic: 'ration',
    summary: words('Ration portability applies to eligible households with an existing NFSA card.',
      'राशन पोर्टेबिलिटी मौजूदा NFSA कार्ड वाले पात्र परिवारों पर लागू है।',
      'ரேஷன் இடமாற்ற வசதி ஏற்கெனவே NFSA அட்டை உள்ள தகுதியான குடும்பங்களுக்குப் பொருந்தும்.',
      'রেশন বহনযোগ্যতার সুবিধা বর্তমান NFSA কার্ড থাকা যোগ্য পরিবারের জন্য।'),
    steps: [step(
      words('Confirm your card type with your state', 'अपने राज्य से कार्ड का प्रकार पता करें',
        'அட்டையின் வகையை மாநிலத் தளத்தில் சரிபார்க்கவும்', 'রাজ্যের পোর্টালে কার্ডের ধরন যাচাই করুন'),
      words('Use the official NFSA directory to find your home state’s ration-card service. Ask whether your household has an AAY or PHH card, or how to apply if you do not have a card.',
        'अपने गृह राज्य की राशन कार्ड सेवा आधिकारिक NFSA सूची में खोजें। पता करें कि आपके परिवार का कार्ड AAY या PHH है या, कार्ड न हो तो, आवेदन कैसे करें।',
        'உங்கள் சொந்த மாநில ரேஷன் அட்டை சேவையை அதிகாரப்பூர்வ NFSA பட்டியலில் தேடுங்கள். குடும்பத்திடம் AAY அல்லது PHH அட்டை உள்ளதா, அட்டை இல்லையெனில் எப்படி விண்ணப்பிப்பது என்று கேளுங்கள்.',
        'সরকারি NFSA তালিকা থেকে নিজের রাজ্যের রেশন কার্ড পরিষেবাটি খুঁজুন। আপনার পরিবারের AAY বা PHH কার্ড আছে কি না, অথবা কার্ড না থাকলে কীভাবে আবেদন করবেন, জেনে নিন।'),
      'nfsaPortals'
    )]
  }
};

export function chooseText(translations, selectedLanguage) {
  return translations[selectedLanguage] ?? translations.en;
}
