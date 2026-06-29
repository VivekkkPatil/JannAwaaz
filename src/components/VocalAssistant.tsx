import React, { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Volume2, VolumeX, X, Send, Languages, Sparkles } from "lucide-react";

interface VocalAssistantProps {
  onClose?: () => void;
}

export default function VocalAssistant({ onClose }: VocalAssistantProps) {
  const [language, setLanguage] = useState<"en" | "hi" | "mr">("mr");
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  
  const [transcript, setTranscript] = useState("");
  const [response, setResponse] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [manualInput, setManualInput] = useState("");

  const recognitionRef = useRef<any>(null);
  const responseEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll response
  useEffect(() => {
    responseEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [response, transcript, errorMsg]);

  // Set up Speech Recognition
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMsg("Speech recognition is not supported in this browser. Please use Chrome/Edge or type below.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;

    // Set recognition language mapping
    if (language === "mr") {
      recognition.lang = "mr-IN";
    } else if (language === "hi") {
      recognition.lang = "hi-IN";
    } else {
      recognition.lang = "en-IN";
    }

    recognition.onstart = () => {
      setIsListening(true);
      setErrorMsg("");
      setTranscript("");
    };

    recognition.onresult = async (event: any) => {
      const text = event.results[0][0].transcript;
      setTranscript(text);
      setIsListening(false);
      await sendToVoiceChatbot(text);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event);
      setIsListening(false);
      if (event.error === "not-allowed") {
        setErrorMsg("Microphone permission denied. Please click the Lock icon in your address bar and enable 'Microphone'.");
      } else if (event.error === "no-speech") {
        setErrorMsg("No speech detected. Please try speaking closer to your mic.");
      } else {
        setErrorMsg(`Speech recognition error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    // Stop speaking when language changes
    window.speechSynthesis.cancel();
    setIsSpeaking(false);

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      window.speechSynthesis.cancel();
    };
  }, [language]);

  // Trigger explanation explicitly
  const triggerExplanation = () => {
    let introText = "";
    if (language === "mr") {
      introText = "नमस्कार! 'सिटीझन हिरो' म्हणजेच मुंबई नागरी साहाय्यक पोर्टलवर आपले सहर्ष स्वागत आहे. या सुविधेद्वारे आपण तीन अतिशय सोप्या गोष्टी करू शकता:\n\n१. रस्त्यावरील खड्डे, कचरा किंवा पाण्याची गळती यांसारख्या समस्या नोंदवण्यासाठी नकाशावर त्या ठिकाणी क्लिक करा.\n\n२. इतर नागरिकांनी नोंदवलेल्या तक्रारींना 'Upvote' किंवा 'Verify' करून पाठिंबा द्या, जेणेकरून महानगरपालिका त्या कामाला सर्वोच्च प्राधान्य देऊन त्वरित दुरुस्ती करेल.\n\n३. आपण नोंदवलेल्या प्रत्येक समस्येसाठी ५० XP आणि ती सुटल्यावर तब्बल १५० XP मिळतील! सर्वाधिक गुण मिळवून आपण लीडरबोर्डवर 'सिटीझन हिरो' म्हणून नावाजले जाल. आपल्याला काही अडचण किंवा प्रश्न असल्यास मला नक्की विचारा!";
    } else if (language === "hi") {
      introText = "नमस्ते! मुंबई नागरिक सहायक पोर्टल में आपका स्वागत है। इस प्लेटफॉर्म का उपयोग करके आप तीन आसान काम कर सकते हैं: \n१. मैप पर सड़क के गड्ढे, कचरा या पानी के लीक जैसी समस्याओं की रिपोर्ट करने के लिए मैप पर कहीं भी क्लिक करें। \n२. अन्य नागरिकों की शिकायतों को 'Upvote' या 'Verify' करके उनकी प्राथमिकता बढ़ा सकते हैं ताकि बीएमसी तुरंत काम करे। \n३. हर रिपोर्ट के लिए आपको ५० XP मिलेंगे, और काम पूरा होने पर १५० XP मिलेंगे! आप लीडरबोर्ड पर नागरिक हीरो बन सकते हैं। यदि कोई प्रश्न हो तो मुझसे पूछें!";
    } else {
      introText = "Hello! Welcome to the Mumbai Citizen Portal. Using this website, you can do three simple things: \n1. Report issues like potholes, garbage, or water leaks by clicking anywhere on the interactive map. \n2. Verify or upvote other citizens' reports to prioritize them for BMC attention so they get resolved faster. \n3. Earn 50 XP for reporting issues, 10 XP for verifying, and 150 XP when they are resolved! Climb the Leaderboard to become a recognized Citizen Hero. Feel free to ask me any questions!";
    }
    setResponse(introText);
    speakText(introText);
  };

  // Set initial welcome text dynamically when language changes (WITHOUT speaking it automatically)
  useEffect(() => {
    // Clear any active speaking when changing language
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    
    // Set a friendly initial helper message in the text pane
    let welcome = "";
    if (language === "mr") {
      welcome = "मराठी भाषा निवडली आहे. मी आपली काय मदत करू शकतो? विचारण्यासाठी खालील माईक बटण दाबा किंवा टाईप करा.";
    } else if (language === "hi") {
      welcome = "हिंदी भाषा चुनी गई है। मैं आपकी क्या सहायता कर सकता हूँ? पूछने के लिए नीचे माइक दबाएं या टाइप करें।";
    } else {
      welcome = "English language selected. How can I assist you? Press the mic button below or type your question.";
    }
    setResponse(welcome);
  }, [language]);

  // Clean text for Text-to-Speech to avoid TTS engine crash or skipping Devanagari text
  const cleanTextForTTS = (textToClean: string, lang: "mr" | "hi" | "en"): string => {
    if (lang === "en") {
      return textToClean.replace(/[*#_\[\]()]/g, "");
    }
    
    let cleaned = textToClean;
    if (lang === "mr") {
      cleaned = cleaned.replace(/Upvote/gi, "अपव्होट");
      cleaned = cleaned.replace(/Verify/gi, "व्हेरिफाय");
      cleaned = cleaned.replace(/XP/gi, "एक्स पी");
      cleaned = cleaned.replace(/BMC/gi, "बी एम सी");
      cleaned = cleaned.replace(/Citizen Hero/gi, "सिटीझन हिरो");
      cleaned = cleaned.replace(/१\./g, "पहिले, ");
      cleaned = cleaned.replace(/२\./g, "दुसरे, ");
      cleaned = cleaned.replace(/३\./g, "तिसरे, ");
    } else if (lang === "hi") {
      cleaned = cleaned.replace(/Upvote/gi, "अपवोट");
      cleaned = cleaned.replace(/Verify/gi, "वेरीफाई");
      cleaned = cleaned.replace(/XP/gi, "एक्स पी");
      cleaned = cleaned.replace(/BMC/gi, "बी एम सी");
      cleaned = cleaned.replace(/Citizen Hero/gi, "सिटीजन हीरो");
      cleaned = cleaned.replace(/१\./g, "पहला, ");
      cleaned = cleaned.replace(/२\./g, "दूसरा, ");
      cleaned = cleaned.replace(/३\./g, "तीसरा, ");
    }

    // Clean brackets and special symbols
    cleaned = cleaned.replace(/['"’“”\(\)\[\]\{\}]/g, "");
    
    // CRITICAL: Remove all remaining Latin/English characters for Marathi/Hindi voices to prevent the speech engine from dropping Devanagari text
    cleaned = cleaned.replace(/[a-zA-Z]+/g, " ");
    
    // Normalize spacing
    cleaned = cleaned.replace(/\s+/g, " ");
    return cleaned.trim();
  };

  // Speak text output
  const speakText = (textToSpeak: string) => {
    if (isMuted) return;

    window.speechSynthesis.cancel();
    setIsSpeaking(true);

    const spokenText = cleanTextForTTS(textToSpeak, language);
    const utterance = new SpeechSynthesisUtterance(spokenText);
    
    // Choose appropriate language accent
    if (language === "mr") {
      utterance.lang = "mr-IN";
    } else if (language === "hi") {
      utterance.lang = "hi-IN";
    } else {
      utterance.lang = "en-IN";
    }

    // Try to find a high-quality local voice
    const voices = window.speechSynthesis.getVoices();
    let matchingVoice = null;
    if (language === "mr") {
      matchingVoice = voices.find(v => v.lang.includes("mr") || v.lang.includes("mr-IN"));
    } else if (language === "hi") {
      matchingVoice = voices.find(v => v.lang.includes("hi") || v.lang.includes("hi-IN"));
    } else {
      matchingVoice = voices.find(v => v.lang.includes("en-IN") || v.lang.includes("en-GB") || v.name.includes("Google"));
    }

    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    utterance.onend = () => {
      setIsSpeaking(false);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  // API Call to vocal chatbot endpoint
  const sendToVoiceChatbot = async (messageText: string) => {
    if (!messageText.trim()) return;

    setIsProcessing(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/voice-chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: messageText, language }),
      });

      if (!res.ok) {
        throw new Error("Failed to contact BMC Vocal Assistant server");
      }

      const data = await res.json();
      setResponse(data.reply || "");
      speakText(data.reply || "");
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Could not connect to assistant. Using local backup reply...");
      
      // Fallback answers locally
      let backupReply = "";
      const query = messageText.toLowerCase();
      
      if (language === "mr") {
        if (query.includes("खड्डा") || query.includes("रस्ता") || query.includes("रस्ते") || query.includes("दुरुस्ती") || query.includes("स्ट्रीटलाईट") || query.includes("pothole") || query.includes("road")) {
          backupReply = "रस्त्यांवरील खड्डे, खराब रस्ते किंवा नागरी समस्यांची तक्रार नोंदवण्यासाठी, नकाशावर कुठेही क्लिक करा, 'Report New Issue' हा पर्याय निवडा आणि आवश्यक माहितीसह फोटो जोडून सबमिट करा! महानगरपालिकेचे दुरुस्ती पथक यावर त्वरित काम सुरू करेल आणि आपल्याला ५० XP मिळतील.";
        } else if (query.includes("पाणी") || query.includes("गळती") || query.includes("ड्रेनेज") || query.includes("नळ") || query.includes("पाणीपुरवठा") || query.includes("water") || query.includes("leak") || query.includes("drain")) {
          backupReply = "पाण्याची गळती, तुंबलेली गटारे किंवा पाणीपुरवठ्याची तक्रार आपण 'Water Supply' या श्रेणीअंतर्गत नोंदवू शकता. नकाशावरील इतर तक्रारींचे त्वरित निवारण करण्यासाठी आपण त्यांना 'Upvote' किंवा 'Verify' देखील करू शकता!";
        } else if (query.includes("कचरा") || query.includes("घाण") || query.includes("कचरापेटी") || query.includes("स्वच्छता") || query.includes("कुंडी") || query.includes("garbage") || query.includes("trash") || query.includes("waste")) {
          backupReply = "कचरा साचणे किंवा अस्वच्छतेची तक्रार नोंदवण्यासाठी कृपया 'Garbage & Waste' ही श्रेणी निवडा. आपल्या प्रत्येक सत्यापित तक्रारीसाठी आपल्याला ५० XP मिळतील आणि ती कचरापेटी साफ झाल्यावर १५0 XP दिले जातील!";
        } else if (query.includes("पॉइंट") || query.includes("गुण") || query.includes("एक्सपी") || query.includes("लीडरबोर्ड") || query.includes("बक्षीस") || query.includes("रँक") || query.includes("पातळी") || query.includes("लेव्हल") || query.includes("xp") || query.includes("leaderboard")) {
          backupReply = "नवीन तक्रार नोंदवल्यास ५० XP, इतर तक्रारींचे सत्यापन ('Verify') केल्यास १० XP आणि समस्या पूर्णपणे सुटल्यावर तब्बल १५० XP मिळतात! सर्वाधिक गुण मिळवणारे नागरिक लीडरबोर्डवर 'सिटीजन हिरो' म्हणून नावाजले जातात आणि मानाचे बॅज मिळवतात.";
        } else if (query.includes("नोंद") || query.includes("कशी करू") || query.includes("कसे करू") || query.includes("कशी करायची") || query.includes("कसे करायचे") || query.includes("तक्रार कशी") || query.includes("नकाशा") || query.includes("मॅप") || query.includes("map")) {
          backupReply = "या नकाशाचा वापर करणे खूप सोपे आहे! आपल्याला मुंबईत कुठेही नागरी समस्या दिसल्यास नकाशावर त्या ठिकाणी क्लिक करा. तिथे एक फॉर्म उघडेल, त्यात समस्येचा फोटो आणि माहिती भरून 'Submit' करा. इतर नागरिकांच्या तक्रारींना आपण पाठिंबा देऊ शकता.";
        } else if (query.includes("व्हेरिफाय") || query.includes("पडताळणी") || query.includes("पाठिंबा") || query.includes("अपव्होट") || query.includes("समर्थन") || query.includes("verify") || query.includes("upvote")) {
          backupReply = "इतर नागरिकांनी नोंदवलेल्या तक्रारींवर क्लिक करून आपण 'Upvote' किंवा 'Verify' बटण दाबून त्यांचे समर्थन करू शकता. जास्त पडताळणी मिळालेल्या समस्यांना बीएमसी प्राधान्याने सोडवते, आणि आपल्याला १० XP मिळतात!";
        } else if (query.includes("कोण") || query.includes("नाव") || query.includes("असिस्टंट") || query.includes("बॉट") || query.includes("साहाय्यक") || query.includes("assistant") || query.includes("bot")) {
          backupReply = "मी आपला बीएमसी अधिकृत व्हॉइस असिस्टंट आहे! मी मुंबईतील नागरिकांना समस्या नोंदवण्यासाठी मार्गदर्शन करतो. आपण मला खड्डे, कचरा, वॉटर लीक, गुण मिळवणे किंवा मॅपचा वापर कसा करावा याबद्दल काहीही विचारू शकता.";
        } else if (query.includes("धन्यवाद") || query.includes("आभार") || query.includes("थँक्यू") || query.includes("मस्त") || query.includes("छान") || query.includes("thank")) {
          backupReply = "आपले खूप खूप धन्यवाद! एक सुजाण आणि जागरूक नागरिक म्हणून मुंबईला सुंदर आणि सुरक्षित ठेवण्यात आपला सहभाग अत्यंत मोलाचा आहे. जय महाराष्ट्र!";
        } else if (query.includes("नमस्कार") || query.includes("हॅलो") || query.includes("हाय") || query.includes("शुभ प्रभात") || query.includes("hello") || query.includes("hi")) {
          backupReply = "नमस्कार! मुंबई नागरी साहाय्यक पोर्टलवर आपले स्वागत आहे. मी आपली काय मदत करू शकतो? आपण मला तक्रारी नोंदवणे, पडताळणी किंवा बक्षिसाबद्दल काहीही विचारू शकता.";
        } else {
          backupReply = "मी बीएमसी अधिकृत व्हॉइस असिस्टंट आहे! नवीन तक्रार नोंदवणे, नकाशा वापरणे, तक्रारींची पडताळणी करणे किंवा गुण मिळवून सिटीजन हिरो बनणे याबद्दल आपण कोणताही प्रश्न विचारू शकता. मी नक्की उत्तर देईन!";
        }
      } else if (language === "hi") {
        if (query.includes("गड्ढा") || query.includes("सड़क") || query.includes("मरम्मत") || query.includes("स्ट्रीटलाइट") || query.includes("pothole") || query.includes("road")) {
          backupReply = "सड़क के गड्ढों या खराब सड़क की शिकायत करने के लिए, मैप पर उस स्थान पर क्लिक करें, 'Report New Issue' चुनें, फोटो और विवरण अपलोड करके सबमिट करें! बीएमसी की टीम तुरंत काम शुरू करेगी और आपको ५० XP मिलेंगे।";
        } else if (query.includes("पानी") || query.includes("लीक") || query.includes("गंदे पानी") || query.includes("ड्रेनेज") || query.includes("water") || query.includes("leak") || query.includes("drain")) {
          backupReply = "पानी के रिसाव या ड्रेनेज की समस्या की शिकायत 'Water Supply' कैटेगरी के तहत की जा सकती है। मैप पर मौजूद अन्य शिकायतों को हल करने के लिए आप उन्हें 'Upvote' या 'Verify' भी कर सकते हैं।";
        } else if (query.includes("कचरा") || query.includes("गंदगी") || query.includes("डस्टबिन") || query.includes("सफाई") || query.includes("garbage") || query.includes("trash") || query.includes("waste")) {
          backupReply = "कूड़े या कचरे की रिपोर्ट करने के लिए कृपया 'Garbage & Waste' कैटेगरी चुनें। आपकी हर सत्यापित रिपोर्ट पर मुंबई को साफ रखने में मदद के लिए ५० XP पॉइंट्स दिए जाते हैं।";
        } else if (query.includes("पॉइंट") || query.includes("एक्सपी") || query.includes("लीडरबोर्ड") || query.includes("लेवल") || query.includes("रैंक") || query.includes("इनाम") || query.includes("xp") || query.includes("leaderboard")) {
          backupReply = "शिकायत दर्ज करने पर ५० XP, रिपोर्ट सत्यापित करने पर १० XP और काम पूरा होने पर १५० XP मिलते हैं! सबसे ज़्यादा पॉइंट वाले नागरिक लीडरबोर्ड पर 'सिटीजन हीरो' के रूप में चमकते हैं।";
        } else if (query.includes("दर्ज") || query.includes("कैसे करें") || query.includes("कैसे करना है") || query.includes("रिपोर्ट") || query.includes("मैप") || query.includes("नक्शा") || query.includes("map")) {
          backupReply = "मैप का उपयोग करना बहुत आसान है! बस मैप पर समस्या वाली जगह पर क्लिक करें, विवरण और फोटो के साथ फॉर्म भरें और 'Submit' कर दें। बीएमसी आपके शिकायत स्थल पर तुरंत कार्रवाई करेगी।";
        } else if (query.includes("वेरीफाई") || query.includes("अपवोट") || query.includes("समर्थन") || query.includes("सत्यापन") || query.includes("verify") || query.includes("upvote")) {
          backupReply = "मैप पर अन्य लोगों द्वारा दर्ज की गई शिकायतों पर क्लिक करें और 'Upvote' या 'Verify' बटन दबाकर उनका समर्थन करें। इससे बीएमसी उन शिकायतों को प्राथमिकता देगी, और आपको १० XP मिलेंगे!";
        } else if (query.includes("कौन") || query.includes("नाम") || query.includes("असिस्टेंट") || query.includes("बॉट") || query.includes("assistant") || query.includes("bot")) {
          backupReply = "मैं आपका बीएमसी वोकल असिस्टेंट हूँ! मैं आपको शिकायत दर्ज करने, मैप का उपयोग करने या पॉइंट कमाने के तरीकों के बारे में जानकारी दे सकता हूँ। कृपया अपना प्रश्न पूछें।";
        } else if (query.includes("धन्यवाद") || query.includes("शुक्रिया") || query.includes("आभार") || query.includes("अच्छा") || query.includes("बढ़िया") || query.includes("thank")) {
          backupReply = "आपका बहुत-बहुत धन्यवाद! एक जिम्मेदार नागरिक के रूप में मुंबई को स्वच्छ और सुरक्षित बनाने में आपका योगदान अमूल्य है।";
        } else if (query.includes("नमस्कार") || query.includes("नमस्ते") || query.includes("हेलो") || query.includes("हाय") || query.includes("hello") || query.includes("hi")) {
          backupReply = "नमस्ते! मुंबई नागरिक पोर्टल में आपका स्वागत है। मैं आपकी क्या सहायता कर सकता हूँ? आप मुझसे शिकायत दर्ज करने, अंक कमाने या मैप के बारे में पूछ सकते हैं।";
        } else {
          backupReply = "मैं आपका बीएमसी वोकल असिस्टेंट हूँ! आप मुझसे शिकायतें दर्ज करने, मैप का उपयोग करने, अंक कमाने या उन्हें सत्यापित करने के बारे में कोई भी प्रश्न पूछ सकते हैं। मैं आपकी पूरी सहायता करूँगा।";
        }
      } else {
        if (query.includes("pothole") || query.includes("road") || query.includes("streetlight") || query.includes("repair") || query.includes("hazard") || query.includes("street")) {
          backupReply = "To report a pothole or road hazard, click on the map at the exact location, select 'Report New Issue', fill in the details with a photo, and submit! BMC road crews will prioritize it, and you'll earn 50 XP.";
        } else if (query.includes("water") || query.includes("leak") || query.includes("drain") || query.includes("supply") || query.includes("clog") || query.includes("pipe") || query.includes("tap")) {
          backupReply = "Water leaks or drainage clogs can be reported under 'Water Supply'. You can also view existing leaks on the map and click 'Upvote' or 'Verify' to raise their priority.";
        } else if (query.includes("garbage") || query.includes("trash") || query.includes("waste") || query.includes("clean") || query.includes("dirt") || query.includes("litter") || query.includes("bin") || query.includes("dustbin")) {
          backupReply = "Overflowing trash or cleaning issues can be logged under 'Garbage & Waste'. Every verified report helps keep Mumbai clean and earns you 50 XP points!";
        } else if (query.includes("point") || query.includes("xp") || query.includes("leaderboard") || query.includes("level") || query.includes("rank") || query.includes("reward") || query.includes("badge")) {
          backupReply = "You earn 50 XP for reporting, 10 XP for verifying others' issues, and 150 XP when BMC successfully resolves an issue! Climb the Leaderboard to earn special civic badges and become a Civic Hero.";
        } else if (query.includes("how to") || query.includes("map") || query.includes("report") || query.includes("click") || query.includes("guide") || query.includes("interactive")) {
          backupReply = "Using our interactive map is simple! Click on any location with a public issue to open the reporting form. Upload a photo, write a brief description, and submit to alert the BMC.";
        } else if (query.includes("verify") || query.includes("upvote") || query.includes("support") || query.includes("vote") || query.includes("agree")) {
          backupReply = "Click on any active issue pin on the map. You will see buttons to 'Upvote' or 'Verify' the issue. Doing this tells the BMC that the issue is real and urgent, earning you 10 XP!";
        } else if (query.includes("who are you") || query.includes("name") || query.includes("assistant") || query.includes("bot") || query.includes("who are") || query.includes("role")) {
          backupReply = "I am your official BMC Vocal Assistant. I guide citizens on how to report local issues, use the interactive map, earn points, and climb the civic leaderboard.";
        } else if (query.includes("thank you") || query.includes("thanks") || query.includes("great") || query.includes("good") || query.includes("nice")) {
          backupReply = "Thank you very much! Your engagement as a responsible citizen is incredibly valuable in keeping Mumbai safe and clean.";
        } else if (query.includes("hello") || query.includes("hi") || query.includes("hey") || query.includes("greetings") || query.includes("welcome")) {
          backupReply = "Hello and welcome to the Mumbai Citizen Portal! How can I assist you today? Feel free to ask about reporting issues, verifying posts, or earning rewards.";
        } else {
          backupReply = "I am your official BMC Vocal Assistant. Feel free to ask me anything about reporting issues on the map, verifying other citizens' issues, or earning XP points to climb the leaderboard!";
        }
      }
      setResponse(backupReply);
      speakText(backupReply);
    } finally {
      setIsProcessing(false);
    }
  };

  const startListening = () => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.warn("Recognition already active", err);
      }
    } else {
      setErrorMsg("Voice recognition system is unavailable. Please type your query below.");
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    setTranscript(manualInput);
    const textToSend = manualInput;
    setManualInput("");
    sendToVoiceChatbot(textToSend);
  };

  // Toggle voice output muting
  const toggleMute = () => {
    if (!isMuted) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
    setIsMuted(!isMuted);
  };

  // Language titles/helpers helper
  const getGreeting = () => {
    if (language === "mr") return "मी तुम्हाला काय मदत करू शकतो?";
    if (language === "hi") return "मैं आपकी क्या सहायता कर सकता हूँ?";
    return "How can I help you today?";
  };

  const getSubtext = () => {
    if (language === "mr") return "बीएमसी अधिकृत नागरी साहाय्यक (मराठी)";
    if (language === "hi") return "बीएमसी अधिकृत नागरिक सहायक (हिंदी)";
    return "Official BMC Citizen Voice Assistant (English)";
  };

  return (
    <div 
      id="vocal_assistant_card"
      className="bg-white rounded-2xl shadow-2xl border border-indigo-100 max-w-md w-full overflow-hidden flex flex-col transition-all duration-300"
      style={{ maxHeight: "480px" }}
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-800 p-4 text-white flex justify-between items-center shadow-md">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <div className="p-2 bg-indigo-500/30 rounded-lg backdrop-blur-sm animate-pulse">
              <Sparkles className="h-5 w-5 text-indigo-200" />
            </div>
            <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
          </div>
          <div>
            <h3 className="font-semibold text-sm tracking-wide">BMC Voice Assistant</h3>
            <p className="text-xs text-indigo-200">{getSubtext()}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={toggleMute}
            className="p-1.5 hover:bg-white/10 rounded-lg transition"
            title={isMuted ? "Unmute Assistant" : "Mute Assistant"}
            id="vocal_toggle_mute"
          >
            {isMuted ? (
              <VolumeX className="h-4.5 w-4.5 text-red-300" />
            ) : (
              <Volume2 className="h-4.5 w-4.5 text-green-300" />
            )}
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/10 rounded-lg transition"
              id="vocal_close_button"
            >
              <X className="h-4.5 w-4.5 text-white" />
            </button>
          )}
        </div>
      </div>

      {/* Language Bar Selector */}
      <div className="bg-indigo-50/50 px-4 py-2 border-b border-indigo-100 flex items-center justify-between">
        <span className="text-xs font-semibold text-indigo-700 flex items-center gap-1">
          <Languages className="h-3.5 w-3.5" /> Language / भाषा:
        </span>
        <div className="flex space-x-1">
          <button
            onClick={() => setLanguage("mr")}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
              language === "mr"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
            }`}
            id="vocal_lang_mr"
          >
            मराठी
          </button>
          <button
            onClick={() => setLanguage("hi")}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
              language === "hi"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
            }`}
            id="vocal_lang_hi"
          >
            हिंदी
          </button>
          <button
            onClick={() => setLanguage("en")}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
              language === "en"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
            }`}
            id="vocal_lang_en"
          >
            English
          </button>
        </div>
      </div>

      {/* Main Content Pane */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50 flex flex-col">
        {/* Welcome message */}
        <div className="bg-indigo-50/80 border border-indigo-100/50 rounded-xl p-3 text-xs text-indigo-800 self-start max-w-[85%] shadow-sm">
          <p className="font-semibold">{getGreeting()}</p>
          <p className="text-gray-500 mt-1">
            {language === "mr" 
              ? "रस्त्यांवरील खड्डे, कचरा, पाण्याची गळती किंवा नागरी पुरस्कार कसे मिळवावेत याबद्दल विचारा." 
              : language === "hi" 
              ? "सड़क के गड्ढों, कूड़े, पानी के लीक होने या पुरस्कारों के बारे में पूछें।" 
              : "Ask about pothole repairs, trash issues, water leaks, or civic rewards!"}
          </p>
          <button
            onClick={triggerExplanation}
            className="mt-2.5 w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-750 text-white rounded-lg font-bold text-[11px] shadow-sm transition hover:scale-[1.02] active:scale-[0.98]"
            id="vocal_explain_site_btn"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {language === "mr" 
                ? "हे पोर्टल कसे काम करते? (स्पष्टीकरण ऐका)" 
                : language === "hi" 
                ? "यह पोर्टल कैसे काम करता है? (स्पष्टीकरण सुनें)" 
                : "How does this portal work? (Hear explanation)"}
            </span>
          </button>
        </div>

        {/* User Transcript Speech Box */}
        {transcript && (
          <div className="bg-white border border-gray-200 rounded-xl p-3 text-xs text-gray-800 self-end max-w-[85%] shadow-sm">
            <p className="text-[10px] uppercase font-bold text-gray-400 mb-0.5">You Said / तुमचे बोलणे:</p>
            <p className="italic font-medium text-indigo-950">"{transcript}"</p>
          </div>
        )}

        {/* Bot Response Box */}
        {response && (
          <div className="bg-gradient-to-br from-indigo-50 to-indigo-100/40 border border-indigo-100 rounded-xl p-3 text-xs text-indigo-950 self-start max-w-[90%] shadow-sm relative">
            <p className="text-[10px] uppercase font-bold text-indigo-500 mb-0.5">BMC Assistant Response:</p>
            <p className="leading-relaxed whitespace-pre-line">{response}</p>
            
            {isSpeaking && !isMuted && (
              <div className="absolute -bottom-2 -right-2 bg-indigo-600 text-white p-1 rounded-full animate-bounce shadow-md">
                <Volume2 className="h-3.5 w-3.5" />
              </div>
            )}
          </div>
        )}

        {/* Error Notification Alert */}
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs flex flex-col gap-1.5 shadow-inner">
            <div className="flex items-center gap-1.5 font-semibold text-red-800">
              <MicOff className="h-4 w-4" />
              <span>System Alert</span>
            </div>
            <p>{errorMsg}</p>
            {errorMsg.includes("Microphone permission") && (
              <p className="text-[10px] font-medium text-red-600 mt-1 uppercase tracking-wider">
                💡 TIP: Try opening this app in a new tab if iframe permission continues to block your browser.
              </p>
            )}
          </div>
        )}

        {/* Dynamic Visualizer (Speech feedback) */}
        {(isListening || isSpeaking || isProcessing) && (
          <div className="flex items-center justify-center space-x-2 py-2 bg-white/60 rounded-xl border border-dashed border-indigo-100">
            {isListening && (
              <>
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
                <span className="text-xs font-semibold text-red-600">LISTENING... SPEAK NOW / बोला...</span>
                <div className="flex space-x-1 items-center">
                  <span className="w-1 h-3 bg-red-500 rounded animate-bounce delay-75"></span>
                  <span className="w-1 h-4 bg-red-600 rounded animate-bounce delay-150"></span>
                  <span className="w-1 h-2 bg-red-500 rounded animate-bounce delay-300"></span>
                </div>
              </>
            )}
            {isProcessing && (
              <>
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
                <span className="text-xs font-semibold text-indigo-600">PROCESSING WITH GEMINI AI...</span>
              </>
            )}
            {isSpeaking && !isMuted && (
              <>
                <span className="w-2 h-2 rounded-full bg-green-500 animate-ping"></span>
                <span className="text-xs font-semibold text-green-600">SPEAKING RESPONSE / बोलत आहे...</span>
                <div className="flex space-x-1 items-center">
                  <span className="w-1 h-2 bg-green-500 rounded animate-bounce delay-100"></span>
                  <span className="w-1 h-4 bg-green-600 rounded animate-bounce delay-200"></span>
                  <span className="w-1 h-3 bg-green-500 rounded animate-bounce delay-300"></span>
                </div>
              </>
            )}
          </div>
        )}

        <div ref={responseEndRef} />
      </div>

      {/* Control Input Area */}
      <div className="p-3 border-t border-indigo-100 bg-white">
        <div className="flex items-center space-x-2">
          {/* Main Voice Activation Button */}
          <button
            onClick={isListening ? stopListening : startListening}
            className={`p-3.5 rounded-full text-white transition-all shadow-md shrink-0 flex items-center justify-center ${
              isListening
                ? "bg-red-500 hover:bg-red-600 animate-pulse scale-105 shadow-red-200"
                : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100 hover:scale-105"
            }`}
            title={isListening ? "Stop listening" : "Click to speak"}
            id="vocal_mic_action"
          >
            {isListening ? <MicOff className="h-5.5 w-5.5" /> : <Mic className="h-5.5 w-5.5" />}
          </button>

          {/* Manual Input Form */}
          <form onSubmit={handleManualSubmit} className="flex-1 flex space-x-1" id="vocal_input_form">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder={
                language === "mr"
                  ? "येथे टाईप करा किंवा माईक दाबा..."
                  : language === "hi"
                  ? "यहाँ टाइप करें या माइक दबाएं..."
                  : "Type query or press mic..."
              }
              className="flex-1 bg-gray-50 border border-gray-300 rounded-full px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-gray-800 shadow-inner"
              id="vocal_text_input"
            />
            <button
              type="submit"
              disabled={!manualInput.trim()}
              className="p-2.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white disabled:bg-gray-50 disabled:text-gray-300 rounded-full transition-all shrink-0 shadow-sm border border-indigo-100"
              id="vocal_send_text"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
        
        {/* Instruction subtext */}
        <p className="text-[10px] text-center text-gray-400 mt-2 font-medium">
          {language === "mr"
            ? "🎤 बोलण्यासाठी माईक बटणावर क्लिक करा."
            : language === "hi"
            ? "🎤 बात करने के लिए माइक बटन पर क्लिक करें।"
            : "🎤 Click the mic button to speak."}
        </p>
      </div>
    </div>
  );
}
