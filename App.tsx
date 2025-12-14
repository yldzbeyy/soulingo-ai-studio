
import React, { useState, useEffect, useRef } from 'react';
import { AppScreen, AvatarConfig, AvatarState, HistoryItem } from './types';
import Navigation from './components/Navigation';
import Avatar from './components/Avatar';
import { generateSpeech, generateVeoVideoFromImage, blobToBase64, editAvatarImage, askNotebook } from './services/geminiService';
import { Mic, Play, Square, Upload, Loader2, Sparkles, Speaker, Wand2, Film, Check, Music, Volume2, BookOpen, MoveRight, MoveLeft, FileText, MessageSquare, Plus, Trash2 } from 'lucide-react';

// --- Data: Word List ---
const WORD_LIST = [
  { word: "Serendipity", meaning: "The occurrence of events by chance in a happy or beneficial way.", turkish: "Şans eseri güzel bir şey bulma" },
  { word: "Ephemeral", meaning: "Lasting for a very short time.", turkish: "Kısa ömürlü, geçici" },
  { word: "Resilience", meaning: "The capacity to recover quickly from difficulties.", turkish: "Direnç, esneklik" },
  { word: "Eloquent", meaning: "Fluent or persuasive in speaking or writing.", turkish: "Güzel konuşan, hitabeti güçlü" },
  { word: "Inevitable", meaning: "Certain to happen; unavoidable.", turkish: "Kaçınılmaz" },
  { word: "Melancholy", meaning: "A feeling of pensive sadness, typically with no obvious cause.", turkish: "Melankoli, hüzün" },
  { word: "Nostalgia", meaning: "A sentimental longing for the past.", turkish: "Geçmişe özlem" },
  { word: "Paradox", meaning: "A situation, person, or thing that combines contradictory features.", turkish: "Paradoks, çelişki" },
  { word: "Pragmatic", meaning: "Dealing with things sensibly and realistically.", turkish: "Pratik, faydacı" },
  { word: "Quintessential", meaning: "Representing the most perfect or typical example of a quality or class.", turkish: "Mükemmel örnek, öz" },
  { word: "Ubiquitous", meaning: "Present, appearing, or found everywhere.", turkish: "Her yerde bulunan" },
  { word: "Vivid", meaning: "Producing powerful feelings or strong, clear images in the mind.", turkish: "Canlı, parlak" },
  { word: "Whimsical", meaning: "Playfully quaint or fanciful, especially in an appealing and amusing way.", turkish: "Garip ama hoş, kaprisli" },
  { word: "Zealous", meaning: "Having or showing zeal; passionate.", turkish: "Gayretli, şevkli" },
  { word: "Benevolent", meaning: "Well meaning and kindly.", turkish: "İyiliksever" },
  { word: "Cacophony", meaning: "A harsh, discordant mixture of sounds.", turkish: "Ses kirliliği, kakofoni" },
  { word: "Debate", meaning: "A formal discussion on a particular topic.", turkish: "Tartışma" },
  { word: "Eclipse", meaning: "An obscuring of the light from one celestial body by the passage of another.", turkish: "Tutulma" },
  { word: "Fabricate", meaning: "Invent or concoct (something), typically with deceitful intent.", turkish: "Uydurmak, üretmek" },
  { word: "Galaxy", meaning: "A system of millions or billions of stars.", turkish: "Galaksi" },
  { word: "Harmony", meaning: "The combination of simultaneously sounded musical notes to produce chords and chord progressions.", turkish: "Uyum, harmoni" },
  { word: "Iconic", meaning: "Relating to or of the nature of an icon.", turkish: "Simgeleşmiş" },
  { word: "Jubilant", meaning: "Feeling or expressing great happiness and triumph.", turkish: "Coşkulu, sevinçli" },
  { word: "Kinetic", meaning: "Relating to or resulting from motion.", turkish: "Hareketli" },
  { word: "Labyrinth", meaning: "A complicated irregular network of passages or paths.", turkish: "Labirent" },
  { word: "Magnificent", meaning: "Impressively beautiful, elaborate, or extravagant.", turkish: "Muhteşem" },
  { word: "Nebula", meaning: "A cloud of gas and dust in outer space.", turkish: "Bulutsu" },
  { word: "Oasis", meaning: "A fertile spot in a desert where water is found.", turkish: "Vaha" },
  { word: "Pannier", meaning: "A basket, bag, or box carried by a beast of burden.", turkish: "Küfe, sepet" },
  { word: "Quantum", meaning: "A discrete quantity of energy.", turkish: "Kuantum" },
  { word: "Radiant", meaning: "Sending out light; shining or glowing.", turkish: "Parlayan, ışık saçan" },
  { word: "Sabotage", meaning: "Deliberately destroy, damage, or obstruct.", turkish: "Sabotaj" },
  { word: "Tactile", meaning: "Connected with the sense of touch.", turkish: "Dokunsal" },
  { word: "Ultimate", meaning: "Being or happening at the end of a process; final.", turkish: "Nihai, son" },
  { word: "Vacant", meaning: "Having no fixtures, furniture, or inhabitants; empty.", turkish: "Boş" },
  { word: "Wanderlust", meaning: "A strong desire to travel.", turkish: "Gezme tutkusu" },
  { word: "Xenophobia", meaning: "Dislike of or prejudice against people from other countries.", turkish: "Yabancı düşmanlığı" },
  { word: "Yearn", meaning: "Have an intense feeling of longing for something.", turkish: "Hasret çekmek" },
  { word: "Zenith", meaning: "The time at which something is most powerful or successful.", turkish: "Zirve" },
  { word: "Ambition", meaning: "A strong desire to do or to achieve something.", turkish: "Hırs" },
  { word: "Bravery", meaning: "Courageous behavior or character.", turkish: "Cesaret" },
  { word: "Curiosity", meaning: "A strong desire to know or learn something.", turkish: "Merak" },
  { word: "Determination", meaning: "Firmness of purpose.", turkish: "Kararlılık" },
  { word: "Empathy", meaning: "The ability to understand and share the feelings of another.", turkish: "Empati" },
  { word: "Freedom", meaning: "The power or right to act, speak, or think as one wants.", turkish: "Özgürlük" },
  { word: "Gratitude", meaning: "The quality of being thankful.", turkish: "Minnet" },
  { word: "Honesty", meaning: "The quality of being honest.", turkish: "Dürüstlük" },
  { word: "Integrity", meaning: "The quality of being honest and having strong moral principles.", turkish: "Bütünlük, dürüstlük" },
  { word: "Justice", meaning: "Just behavior or treatment.", turkish: "Adalet" }
];

// --- Helper for Audio Context (Browser Native) ---
const playAudio = async (base64Audio: string, audioCtx: AudioContext) => {
    const binaryString = atob(base64Audio);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    const int16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(int16.length);
    for(let i=0; i<int16.length; i++) {
        float32[i] = int16[i] / 32768.0;
    }
    
    const buffer = audioCtx.createBuffer(1, float32.length, 24000);
    buffer.copyToChannel(float32, 0);

    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(audioCtx.destination);
    source.start(0);
    return new Promise((resolve) => {
        source.onended = resolve;
    });
};

const App: React.FC = () => {
  // Global State
  const [screen, setScreen] = useState<AppScreen>(AppScreen.HOME);
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>({ 
      id: '1', 
      type: 'PRESET_1',
      voiceName: 'Puck' // Default voice
  });
  const [avatarState, setAvatarState] = useState<AvatarState>(AvatarState.IDLE);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  // Feature State
  const [textInput, setTextInput] = useState('');
  const [sttResult, setSttResult] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [customImageFile, setCustomImageFile] = useState<File | null>(null);

  // Word Feature State
  const [wordHistory, setWordHistory] = useState<number[]>([]);
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState(0);

  // Notebook Feature State
  const [notebookContext, setNotebookContext] = useState('');
  const [notebookQuery, setNotebookQuery] = useState('');
  const [notebookAnswer, setNotebookAnswer] = useState('');
  const [isProcessingNotebook, setIsProcessingNotebook] = useState(false);
  const [showNotebookInput, setShowNotebookInput] = useState(true);

  // Avatar Studio State
  const [editPrompt, setEditPrompt] = useState('');
  const [isEditingAvatar, setIsEditingAvatar] = useState(false);
  const [isAnimatingAvatar, setIsAnimatingAvatar] = useState(false);
  
  // History Playback State
  const [playingHistoryId, setPlayingHistoryId] = useState<string | null>(null);

  // Refs
  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    // Init Audio Context on first interaction if possible, or lazy load
    if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
    }
    
    // Set random initial word for Word Screen
    const initialIndex = Math.floor(Math.random() * WORD_LIST.length);
    setWordHistory([initialIndex]);
    setCurrentHistoryIndex(0);
  }, []);

  const addToHistory = (type: HistoryItem['type'], text: string, mediaUrl?: string) => {
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      type,
      text,
      timestamp: Date.now(),
      mediaUrl
    };
    setHistory(prev => [newItem, ...prev]);
  };

  const playTTS = async (text: string) => {
    setIsLoading(true);
    setAvatarState(AvatarState.THINKING);

    try {
      const base64Audio = await generateSpeech(text, avatarConfig.voiceName);
      setAvatarState(AvatarState.SPEAKING);
      
      if (audioContextRef.current) {
          if(audioContextRef.current.state === 'suspended') await audioContextRef.current.resume();
          await playAudio(base64Audio, audioContextRef.current);
      }
      
      setAvatarState(AvatarState.HAPPY);
      setTimeout(() => setAvatarState(AvatarState.IDLE), 1000);
    } catch (err) {
      console.error(err);
      setAvatarState(AvatarState.SAD);
    } finally {
      setIsLoading(false);
    }
  };

  // --- TTS Handler ---
  const handleTTS = async () => {
    if (!textInput.trim()) return;
    await playTTS(textInput);
    addToHistory('TTS', textInput);
  };

  // --- STT Handler ---
  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      setAvatarState(AvatarState.IDLE);
    } else {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        alert("Tarayıcınız Ses Tanımayı desteklemiyor");
        return;
      }
      
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US'; 
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsRecording(true);
        setAvatarState(AvatarState.LISTENING);
      };

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0])
          .map((result) => result.transcript)
          .join('');
        setSttResult(transcript);
      };

      recognition.onend = () => {
        setIsRecording(false);
        setAvatarState(AvatarState.HAPPY);
        if (sttResult) addToHistory('STT', sttResult);
        setTimeout(() => setAvatarState(AvatarState.IDLE), 2000);
      };

      recognitionRef.current = recognition;
      recognition.start();
    }
  };

  // --- Word Handler ---
  const handleNextWord = () => {
      // If we are looking at history, just move forward
      if (currentHistoryIndex < wordHistory.length - 1) {
          setCurrentHistoryIndex(prev => prev + 1);
          return;
      }

      // Otherwise pick a new random word
      let newIndex = Math.floor(Math.random() * WORD_LIST.length);
      const currentIndex = wordHistory[currentHistoryIndex];
      // Try to avoid immediate duplicate
      while(newIndex === currentIndex && WORD_LIST.length > 1) {
          newIndex = Math.floor(Math.random() * WORD_LIST.length);
      }
      
      setWordHistory(prev => [...prev, newIndex]);
      setCurrentHistoryIndex(prev => prev + 1);
  };

  const handlePrevWord = () => {
      if (currentHistoryIndex > 0) {
          setCurrentHistoryIndex(prev => prev - 1);
      }
  };

  // --- Notebook Handler ---
  const handleNotebookUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = ev.target?.result as string;
        setNotebookContext(text);
        setShowNotebookInput(false); // Switch to chat view
      };
      reader.readAsText(file);
    }
  };

  const handleNotebookAsk = async () => {
    if (!notebookQuery.trim() || !notebookContext) return;
    setIsProcessingNotebook(true);
    setAvatarState(AvatarState.THINKING);

    try {
      const answer = await askNotebook(notebookContext, notebookQuery);
      setNotebookAnswer(answer);
      setAvatarState(AvatarState.SPEAKING);
      
      // Optionally read the answer
      // await playTTS(answer);
      
      addToHistory('NOTEBOOK', `Q: ${notebookQuery} | A: ${answer}`);
      setTimeout(() => setAvatarState(AvatarState.IDLE), 2000);
    } catch (err) {
      console.error(err);
      setAvatarState(AvatarState.SAD);
    } finally {
      setIsProcessingNotebook(false);
    }
  };

  // --- Avatar Studio Handlers ---
  const handleAvatarEdit = async () => {
      if (!avatarConfig.customImage || !editPrompt) return;
      setIsEditingAvatar(true);
      
      try {
          // Extract base64 part
          const base64 = avatarConfig.customImage.split(',')[1];
          const newImage = await editAvatarImage(base64, editPrompt);
          setAvatarConfig(prev => ({
              ...prev,
              customImage: newImage,
              customVideoUrl: undefined // Reset video if image changes
          }));
          setEditPrompt('');
      } catch (err) {
          console.error(err);
          alert("Failed to edit avatar");
      } finally {
          setIsEditingAvatar(false);
      }
  };

  const handleGenerateSpeakingAvatar = async () => {
      if (!avatarConfig.customImage) return;
      setIsAnimatingAvatar(true);

      try {
           const base64 = avatarConfig.customImage.split(',')[1];
           // Preset prompt for speaking loop
           const videoUrl = await generateVeoVideoFromImage(
               base64, 
               "Close up portrait of this character speaking naturally, mouth moving, looking at camera, blinking, high quality"
           );
           
           setAvatarConfig(prev => ({
               ...prev,
               customVideoUrl: videoUrl
           }));
      } catch (err) {
          console.error(err);
          alert("Failed to generate avatar video. Ensure paid API key.");
      } finally {
          setIsAnimatingAvatar(false);
      }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          setCustomImageFile(file);
          // Set as avatar config
          const reader = new FileReader();
          reader.onload = (ev) => {
             setAvatarConfig(prev => ({ 
                 ...prev,
                 id: 'custom', 
                 type: 'CUSTOM', 
                 customImage: ev.target?.result as string,
                 customVideoUrl: undefined // Reset previous video
             }));
          };
          reader.readAsDataURL(file);
      }
  }

  // --- History Player Handler ---
  const handlePlayHistory = async (item: HistoryItem) => {
    if (playingHistoryId) return;
    setPlayingHistoryId(item.id);

    try {
        if (item.type === 'NOTEBOOK') {
           // For notebook, read the answer part
           const answer = item.text.split('A: ')[1];
           if (answer) await playTTS(answer);
        } else {
           await playTTS(item.text);
        }
    } catch (e) {
        console.error("History Playback Error", e);
    } finally {
        setPlayingHistoryId(null);
    }
  };

  // --- Renderers ---

  const renderHome = () => (
    <div className="flex flex-col gap-6 p-6 relative overflow-hidden">
      {/* Background English Words */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.12] select-none">
        <div className="absolute top-8 left-4 text-[38px] font-black text-slate-400 rotate-[-15deg]">HELLO</div>
        <div className="absolute top-20 right-6 text-[32px] font-bold text-slate-400 rotate-[10deg]">WORLD</div>
        <div className="absolute top-[35px] left-8 text-[36px] font-extrabold text-slate-400 rotate-[5deg]">LEARN</div>
        <div className="absolute top-[50px] right-10 text-[34px] font-semibold text-slate-400 rotate-[-8deg]">SPEAK</div>
        <div className="absolute top-[65px] left-5 text-[35px] font-black text-slate-400 rotate-[12deg]">LISTEN</div>
        <div className="absolute top-[80px] right-7 text-[33px] font-bold text-slate-400 rotate-[-5deg]">READ</div>
        <div className="absolute top-[95px] left-9 text-[37px] font-extrabold text-slate-400 rotate-[8deg]">WRITE</div>
        <div className="absolute top-[110px] right-5 text-[31px] font-semibold text-slate-400 rotate-[-12deg]">VOCAB</div>
        <div className="absolute top-[125px] left-6 text-[39px] font-black text-slate-400 rotate-[3deg]">PRACTICE</div>
        <div className="absolute top-[140px] right-8 text-[34px] font-bold text-slate-400 rotate-[-10deg]">ENGLISH</div>
        <div className="absolute top-[155px] left-7 text-[36px] font-extrabold text-slate-400 rotate-[7deg]">STUDY</div>
        <div className="absolute top-[170px] right-9 text-[32px] font-semibold text-slate-400 rotate-[-6deg]">TALK</div>
        <div className="absolute top-[185px] left-4 text-[38px] font-black text-slate-400 rotate-[11deg]">WORD</div>
        <div className="absolute top-[200px] right-6 text-[35px] font-bold text-slate-400 rotate-[-9deg]">LANGUAGE</div>
        <div className="absolute top-[215px] left-8 text-[33px] font-extrabold text-slate-400 rotate-[4deg]">GRAMMAR</div>
        <div className="absolute top-[230px] right-5 text-[37px] font-semibold text-slate-400 rotate-[-13deg]">PRONOUNCE</div>
        <div className="absolute top-[245px] left-9 text-[31px] font-black text-slate-400 rotate-[6deg]">FLUENT</div>
        <div className="absolute top-[260px] right-7 text-[36px] font-bold text-slate-400 rotate-[-7deg]">CONVERSATION</div>
        <div className="absolute top-[275px] left-5 text-[34px] font-extrabold text-slate-400 rotate-[9deg]">VOCABULARY</div>
        <div className="absolute top-[290px] right-8 text-[38px] font-semibold text-slate-400 rotate-[-4deg]">PRACTICE</div>
        <div className="absolute top-[305px] left-6 text-[33px] font-black text-slate-400 rotate-[8deg]">COMMUNICATE</div>
        <div className="absolute top-[320px] right-10 text-[35px] font-bold text-slate-400 rotate-[-11deg]">UNDERSTAND</div>
        <div className="absolute top-[335px] left-8 text-[37px] font-extrabold text-slate-400 rotate-[6deg]">IMPROVE</div>
        <div className="absolute top-[350px] right-5 text-[32px] font-semibold text-slate-400 rotate-[-9deg]">SKILL</div>
        <div className="absolute top-[365px] left-9 text-[36px] font-black text-slate-400 rotate-[12deg]">MASTER</div>
        <div className="absolute top-[380px] right-7 text-[34px] font-bold text-slate-400 rotate-[-5deg]">FLUENCY</div>
      </div>

      <div className="text-center space-y-2 mt-2 relative z-10">
        <h1 className="text-4xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 tracking-tight">
          SUOLINGO
        </h1>
        <p className="text-slate-600 font-medium text-sm"></p>
      </div>

      <div className="my-4 flex justify-center relative z-10">
        <Avatar config={avatarConfig} state={avatarState} size="xl" showStatus={false} />
      </div>

      <div className="grid grid-cols-2 gap-3 relative z-10">
        <button onClick={() => setScreen(AppScreen.TTS)} className="glass-panel p-5 rounded-xl flex flex-col items-center gap-3 hover:shadow-lg hover:scale-[1.02] transition-all duration-300 border border-slate-200">
            <div className="p-3 bg-blue-100 rounded-xl text-blue-600">
              <Speaker size={22} />
            </div>
            <span className="font-semibold text-xs text-slate-700">Metni Sese</span>
        </button>

        <button onClick={() => setScreen(AppScreen.STT)} className="glass-panel p-5 rounded-xl flex flex-col items-center gap-3 hover:shadow-lg hover:scale-[1.02] transition-all duration-300 border border-slate-200">
            <div className="p-3 bg-indigo-100 rounded-xl text-indigo-600">
              <Mic size={22} />
            </div>
            <span className="font-semibold text-xs text-slate-700">Sesi Metne</span>
        </button>

         <button onClick={() => setScreen(AppScreen.WORD)} className="glass-panel p-5 rounded-xl flex flex-col items-center gap-3 hover:shadow-lg hover:scale-[1.02] transition-all duration-300 border border-slate-200">
            <div className="p-3 bg-emerald-100 rounded-xl text-emerald-600">
              <BookOpen size={22} />
            </div>
            <span className="font-semibold text-xs text-slate-700">Kelime Kartları</span>
        </button>

        <button onClick={() => setScreen(AppScreen.NOTEBOOK)} className="glass-panel p-5 rounded-xl flex flex-col items-center gap-3 hover:shadow-lg hover:scale-[1.02] transition-all duration-300 border border-slate-200">
            <div className="p-3 bg-amber-100 rounded-xl text-amber-600">
              <FileText size={22} />
            </div>
            <span className="font-semibold text-xs text-slate-700">Not Defteri</span>
        </button>
      </div>
    </div>
  );

  const renderTTS = () => (
    <div className="p-6 flex flex-col items-center gap-6 h-full">
      <h2 className="text-2xl font-bold text-slate-800">Metni Sese</h2>
      <Avatar config={avatarConfig} state={avatarState} size="2xl" />
      
      <div className="w-full glass-panel rounded-xl p-5 border border-slate-200">
        <textarea
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder="Sese dönüştürmek için metin girin..."
          className="w-full bg-transparent border-none focus:ring-0 text-base resize-none h-36 text-slate-800 placeholder-slate-400 font-medium"
          maxLength={500}
        />
        <div className="flex justify-between items-center text-xs mt-3 border-t border-slate-200 pt-3">
          <span className="text-slate-500 font-medium">{textInput.length}/500</span>
          <button 
            onClick={handleTTS}
            disabled={isLoading || !textInput}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-lg flex items-center gap-2 transition-all font-semibold text-sm shadow-md"
          >
            {isLoading ? <Loader2 className="animate-spin" size={18} /> : <Play size={18} fill="white" />}
            {isLoading ? "İşleniyor..." : "Oluştur"}
          </button>
        </div>
      </div>
    </div>
  );

  const renderSTT = () => (
    <div className="p-6 flex flex-col items-center gap-6 h-full">
      <h2 className="text-2xl font-bold text-slate-800">Sesi Metne</h2>
      <Avatar config={avatarConfig} state={avatarState} size="2xl" />
      
      <div className="relative">
        <button
          onClick={toggleRecording}
          className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 ${
            isRecording 
              ? 'bg-red-500 scale-110 shadow-xl shadow-red-500/40' 
              : 'bg-indigo-600 hover:bg-indigo-700 shadow-lg'
          }`}
        >
          {isRecording ? <Square size={36} fill="white" /> : <Mic size={36} fill="white" />}
        </button>
      </div>
      
      <div className="w-full glass-panel min-h-[180px] rounded-xl p-6 text-center border border-slate-200">
        {sttResult ? (
          <p className="text-base leading-relaxed text-slate-800 font-medium">{sttResult}</p>
        ) : (
          <p className="text-slate-500 italic font-medium">Mikrofon butonuna tıklayın ve konuşmaya başlayın...</p>
        )}
      </div>
    </div>
  );

  const renderWord = () => {
      // Safety check
      if (wordHistory.length === 0) return null;
      
      const currentIndex = wordHistory[currentHistoryIndex];
      const item = WORD_LIST[currentIndex];
      
      const handleSpeakWord = async () => {
        await playTTS(item.word);
      };
      
      return (
        <div className="p-6 flex flex-col items-center justify-start h-full gap-6 pt-8">
             <h2 className="text-2xl font-bold text-slate-800">Kelime Kartları</h2>
             
             <div className="w-full glass-panel p-8 rounded-xl text-center space-y-6 relative overflow-hidden group min-h-[380px] flex flex-col justify-center border border-slate-200 shadow-lg">
                 <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />
                 
                 <div className="mt-4 relative">
                     <button
                       onClick={handleSpeakWord}
                       disabled={isLoading}
                       className="absolute -right-2 -top-2 p-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-full shadow-lg transition-all z-10"
                       title="Kelimeyi Seslendir"
                     >
                       {isLoading && avatarState === AvatarState.THINKING ? (
                         <Loader2 size={20} className="animate-spin text-white" />
                       ) : (
                         <Volume2 size={20} className="text-white" />
                       )}
                     </button>
                     <h3 className="text-5xl font-black text-slate-900 tracking-tight mb-4">{item.word}</h3>
                     <p className="text-emerald-600 text-xl font-bold">{item.turkish}</p>
                 </div>
                 
                 <div className="border-t border-slate-200 pt-6">
                     <p className="text-slate-600 italic text-lg leading-relaxed font-medium">"{item.meaning}"</p>
                 </div>
             </div>

             <div className="flex gap-3 w-full">
                <button 
                    onClick={handlePrevWord}
                    disabled={currentHistoryIndex === 0}
                    className="flex-1 flex items-center justify-center gap-2 bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-200 px-5 py-4 rounded-xl font-semibold transition-all border border-slate-300 text-sm text-slate-700"
                >
                    <MoveLeft size={18} /> Önceki
                </button>
                
                <button 
                    onClick={handleNextWord}
                    className="flex-[2] flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 px-6 py-4 rounded-xl font-semibold shadow-md hover:scale-[1.02] transition-transform text-sm text-white"
                >
                    Sonraki Kelime <MoveRight size={18} />
                </button>
             </div>
        </div>
      );
  }

  const renderNotebook = () => (
    <div className="p-6 pb-24 h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-800">Not Defteri</h2>
          {notebookContext && !showNotebookInput && (
              <button onClick={() => setNotebookContext('')} className="text-xs text-red-500 flex items-center gap-1 font-semibold hover:text-red-600 transition">
                  <Trash2 size={14} /> Temizle
              </button>
          )}
      </div>

      {!notebookContext ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-6 animate-float">
             <div className="w-24 h-24 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600 border border-amber-200">
                 <FileText size={48} />
             </div>
             <div className="space-y-2">
                 <h3 className="text-xl font-bold text-slate-800">Çalışma Materyali Ekle</h3>
                 <p className="text-slate-600 text-sm max-w-xs mx-auto">
                     Notlarınızı, makalelerinizi veya özetlerinizi yapıştırın. Sadece bu içeriğe dayalı soruları cevaplayacağım.
                 </p>
             </div>
             
             <div className="w-full glass-panel p-5 rounded-xl border border-slate-200">
                 <textarea 
                     className="w-full h-36 bg-transparent resize-none focus:outline-none text-sm text-slate-800 placeholder-slate-400 font-medium"
                     placeholder="Metninizi buraya yapıştırın..."
                     onChange={(e) => setNotebookContext(e.target.value)}
                 />
                 <div className="flex items-center justify-center mt-3 border-t border-slate-200 pt-3 relative">
                     <span className="text-xs text-slate-400 absolute bg-white px-3 -top-3 font-semibold">VEYA</span>
                     <label className="cursor-pointer flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 mt-2 font-semibold transition">
                         <Upload size={16} /> .txt Dosyası Yükle
                         <input type="file" accept=".txt" className="hidden" onChange={handleNotebookUpload} />
                     </label>
                 </div>
             </div>
          </div>
      ) : (
          <div className="flex-1 flex flex-col gap-4">
              {/* Context Indicator */}
              <div className="glass-panel p-4 rounded-xl flex items-center justify-between bg-amber-50 border border-amber-200">
                  <div className="flex items-center gap-2 text-amber-700 text-sm font-semibold">
                      <BookOpen size={18} />
                      <span className="truncate max-w-[200px]">İçerik ({notebookContext.length} karakter)</span>
                  </div>
                  <button onClick={() => setShowNotebookInput(!showNotebookInput)} className="text-xs text-slate-600 hover:text-slate-800 font-semibold transition">
                      {showNotebookInput ? 'Gizle' : 'Göster'}
                  </button>
              </div>

              {showNotebookInput && (
                   <textarea 
                   value={notebookContext}
                   onChange={(e) => setNotebookContext(e.target.value)}
                   className="w-full h-32 bg-slate-50 rounded-lg p-3 text-xs text-slate-700 resize-none focus:outline-none mb-4 border border-slate-200 font-medium"
               />
              )}

              {/* Chat Area */}
              <div className="flex-1 overflow-y-auto space-y-4">
                  <div className="flex gap-3">
                       <Avatar config={avatarConfig} state={AvatarState.IDLE} size="sm" />
                       <div className="bg-blue-50 rounded-xl p-3 text-sm border border-blue-100 text-slate-700 font-medium">
                           Notlarınızı okudum. Ne öğrenmek istersiniz?
                       </div>
                  </div>
                  
                  {notebookAnswer && (
                      <>
                      <div className="flex gap-3 justify-end">
                          <div className="bg-blue-600 rounded-xl rounded-br-sm p-3 text-sm text-white font-medium">
                              {notebookQuery}
                          </div>
                      </div>
                      <div className="flex gap-3">
                           <Avatar config={avatarConfig} state={isProcessingNotebook ? AvatarState.THINKING : AvatarState.SPEAKING} size="sm" />
                           <div className="bg-slate-100 rounded-xl rounded-bl-sm p-3 text-sm border border-slate-200 text-slate-700 font-medium">
                               {isProcessingNotebook ? <Loader2 size={16} className="animate-spin" /> : notebookAnswer}
                           </div>
                      </div>
                      </>
                  )}
              </div>

              {/* Input Area */}
              <div className="glass-panel p-3 rounded-xl flex items-center gap-2 border border-slate-200">
                  <input 
                      type="text" 
                      value={notebookQuery}
                      onChange={(e) => setNotebookQuery(e.target.value)}
                      placeholder="Bir soru sorun..."
                      className="flex-1 bg-transparent p-2 focus:outline-none text-sm text-slate-800 placeholder-slate-400 font-medium"
                      onKeyDown={(e) => e.key === 'Enter' && handleNotebookAsk()}
                  />
                  <button 
                      onClick={handleNotebookAsk}
                      disabled={isProcessingNotebook || !notebookQuery}
                      className="p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition font-semibold"
                  >
                      {isProcessingNotebook ? <Loader2 size={18} className="animate-spin"/> : <MessageSquare size={18} />}
                  </button>
              </div>
          </div>
      )}
    </div>
  );

  const renderHistory = () => (
    <div className="p-6 pb-24">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Geçmiş</h2>
        <button onClick={() => setHistory([])} className="text-xs text-red-500 hover:text-red-600 font-semibold transition">Tümünü Temizle</button>
      </div>
      
      <div className="space-y-3">
        {history.length === 0 ? (
          <div className="text-center text-slate-500 mt-10 font-medium">Henüz geçmiş yok.</div>
        ) : (
          history.map(item => (
            <div key={item.id} className="glass-panel p-4 rounded-xl flex flex-col gap-3 border border-slate-200 hover:shadow-md transition">
              <div className="flex justify-between items-start">
                <span className={`text-xs px-3 py-1.5 rounded-lg font-semibold uppercase tracking-wider ${
                  item.type === 'TTS' ? 'bg-blue-100 text-blue-700' : 
                  item.type === 'STT' ? 'bg-indigo-100 text-indigo-700' : 
                  item.type === 'NOTEBOOK' ? 'bg-amber-100 text-amber-700' :
                  'bg-emerald-100 text-emerald-700'
                }`}>
                  {item.type === 'TTS' ? 'Metni Sese' : item.type === 'STT' ? 'Sesi Metne' : item.type === 'NOTEBOOK' ? 'Not Defteri' : 'Kelime'}
                </span>
                <span className="text-[10px] text-slate-500 font-medium">{new Date(item.timestamp).toLocaleTimeString('tr-TR')}</span>
              </div>
              
              <div className="flex justify-between items-center gap-3">
                  <p className="text-sm text-slate-700 flex-1 line-clamp-3 font-medium">{item.text}</p>
                  
                  {(item.type === 'TTS' || item.type === 'STT' || item.type === 'NOTEBOOK') && (
                      <button 
                          onClick={() => handlePlayHistory(item)}
                          disabled={!!playingHistoryId}
                          className={`p-2.5 rounded-lg transition-all shrink-0 ${
                              playingHistoryId === item.id 
                              ? 'bg-blue-600 text-white' 
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                      >
                          {playingHistoryId === item.id ? <Loader2 size={16} className="animate-spin" /> : <Volume2 size={16} />}
                      </button>
                  )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="p-6 pb-24 flex flex-col items-center gap-6">
      <h2 className="text-2xl font-bold text-slate-800 text-center">Avatar Stüdyosu</h2>
      
      {/* Current Avatar Preview */}
      <div className="relative group">
          <Avatar config={avatarConfig} state={AvatarState.IDLE} size="lg" />
          {avatarConfig.type === 'CUSTOM' && (
            <div className="absolute -bottom-2 -right-2 bg-blue-600 rounded-lg p-2.5 border-2 border-blue-400 shadow-lg">
                <Wand2 size={16} className="text-white" />
            </div>
          )}
      </div>

      {/* Voice Selection */}
      <div className="w-full glass-panel p-5 rounded-xl space-y-4 border border-slate-200">
          <h3 className="font-semibold text-sm text-slate-700 flex items-center gap-2">
              <Music size={18} /> Ses Seçimi
          </h3>
          <div className="grid grid-cols-2 gap-2">
             {['Puck', 'Fenrir', 'Kore', 'Aoede'].map((voice) => (
                 <button
                    key={voice}
                    onClick={() => setAvatarConfig(prev => ({...prev, voiceName: voice}))}
                    className={`flex items-center justify-between p-3 rounded-lg text-sm font-semibold transition-all border ${
                        avatarConfig.voiceName === voice 
                        ? 'bg-blue-600 text-white border-blue-500' 
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                 >
                     <span>{voice}</span>
                     {avatarConfig.voiceName === voice && <Check size={16} />}
                 </button>
             ))}
          </div>
          <p className="text-[10px] text-slate-500 font-medium">Puck/Fenrir (Erkek), Kore/Aoede (Kadın)</p>
      </div>

      <div className="w-full grid grid-cols-2 gap-3">
        <button 
          onClick={() => setAvatarConfig(prev => ({ ...prev, id: '1', type: 'PRESET_1' }))}
          className={`glass-panel p-4 rounded-xl flex flex-col items-center gap-2 border font-semibold transition ${
            avatarConfig.type === 'PRESET_1' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
           <span className="text-sm">Erkek</span>
        </button>

        <button 
          onClick={() => setAvatarConfig(prev => ({ ...prev, id: '2', type: 'PRESET_2' }))}
          className={`glass-panel p-4 rounded-xl flex flex-col items-center gap-2 border font-semibold transition ${
            avatarConfig.type === 'PRESET_2' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <span className="text-sm">Kadın</span>
        </button>
      </div>

      {/* AI Studio Controls */}
      <div className="w-full glass-panel p-5 rounded-xl space-y-4 border border-slate-200">
          <h3 className="font-semibold text-lg flex items-center gap-2 text-slate-700">
            <Sparkles className="text-blue-600" size={20} /> 
            Özel Avatar
          </h3>

          {/* 1. Upload */}
          <label className="cursor-pointer flex items-center gap-3 p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition border border-slate-200">
             <Upload size={20} className="text-blue-600" />
             <span className="text-sm font-semibold text-slate-700">Fotoğraf Yükle</span>
             <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
          </label>

          {avatarConfig.type === 'CUSTOM' && (
              <>
                  <div className="h-px bg-slate-200 my-3" />
                  
                  {/* 2. Edit Image */}
                  <div className="space-y-3">
                      <label className="text-xs text-slate-600 uppercase font-semibold tracking-wider">AI Düzenleme</label>
                      <div className="flex gap-2">
                          <input 
                            type="text" 
                            value={editPrompt}
                            onChange={(e) => setEditPrompt(e.target.value)}
                            placeholder="örn. Onu bir sibernetik yap" 
                            className="flex-1 bg-white rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 border border-slate-200 text-slate-800 placeholder-slate-400 font-medium"
                          />
                          <button 
                            onClick={handleAvatarEdit}
                            disabled={isEditingAvatar || !editPrompt}
                            className="bg-blue-600 p-2.5 rounded-lg disabled:opacity-50 hover:bg-blue-700 transition"
                          >
                             {isEditingAvatar ? <Loader2 size={18} className="animate-spin text-white"/> : <Wand2 size={18} className="text-white" />}
                          </button>
                      </div>
                  </div>

                  <div className="h-px bg-slate-200 my-3" />

                  {/* 3. Generate Video Loop */}
                  <div className="space-y-3">
                      <label className="text-xs text-slate-600 uppercase font-semibold tracking-wider">Animasyon</label>
                      <button 
                        onClick={handleGenerateSpeakingAvatar}
                        disabled={isAnimatingAvatar}
                        className={`w-full py-4 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all border ${
                            avatarConfig.customVideoUrl 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                            : 'bg-blue-600 hover:bg-blue-700 border-blue-500 text-white'
                        }`}
                      >
                         {isAnimatingAvatar ? (
                             <>
                                <Loader2 size={16} className="animate-spin"/> Oluşturuluyor...
                             </>
                         ) : avatarConfig.customVideoUrl ? (
                             <>
                                <Film size={16} /> Aktif
                             </>
                         ) : (
                             <>
                                <Check size={16} /> Döngü Oluştur
                             </>
                         )}
                      </button>
                      <p className="text-[10px] text-slate-500 text-center font-medium">
                          Veo modeli kullanır. ~1 dakika sürer.
                      </p>
                  </div>
              </>
          )}
      </div>
    </div>
  );

  const renderScreen = () => {
    switch(screen) {
      case AppScreen.HOME: return renderHome();
      case AppScreen.TTS: return renderTTS();
      case AppScreen.STT: return renderSTT();
      case AppScreen.WORD: return renderWord();
      case AppScreen.NOTEBOOK: return renderNotebook();
      case AppScreen.HISTORY: return renderHistory();
      case AppScreen.SETTINGS: return renderSettings();
      default: return renderHome();
    }
  };

  return (
    <div className="phone-frame">
      <div className="phone-screen bg-gradient-to-br from-slate-50 to-blue-50 text-slate-900">
        <main className={`flex-1 pb-24 ${screen === AppScreen.HOME ? 'overflow-hidden' : 'overflow-y-auto'}`}>
          {renderScreen()}
        </main>
        <Navigation currentScreen={screen} onNavigate={setScreen} />
      </div>
    </div>
  );
};

export default App;
