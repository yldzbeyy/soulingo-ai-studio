# Gerekli kütüphaneleri içe aktarıyoruz
import tkinter as tk
from tkinter import scrolledtext
import speech_recognition as sr
import threading
import os
import time

# --- YENİ VE EN GELİŞMİŞ ÇÖZÜM: ElevenLabs TTS ---
from elevenlabs.client import ElevenLabs
from elevenlabs import save
import pygame

# --- KULLANICI AYARI: API ANAHTARINIZI BURAYA GİRİN ---
ELEVENLABS_API_KEY = "BURAYA_API_ANAHTARINIZI_YAPISTIRIN"

# Ses dosyasının adı
SES_DOSYASI = "output.mp3"


def speak_thread_target(app_instance, text):
    """
    Thread'in hedef fonksiyonu. ElevenLabs ile sesi oluşturur,
    pygame.mixer ile oynatır ve durumu ana uygulamaya bildirir.
    """
    if ELEVENLABS_API_KEY == "sk_4a63bbe4cbac885c74ac223d1886fc5efe29ff20c423f41f":
        error_msg = "Lütfen API anahtarınızı girin."
        print(error_msg)
        app_instance.root.after(0, app_instance.on_tts_finished, False, error_msg)
        return

    success = False
    error_msg = None
    try:
        client = ElevenLabs(api_key=ELEVENLABS_API_KEY)
        
        # --- DÜZELTME: Kütüphanenin en güncel ve doğru yöntemi kullanılıyor ---
        # 'generate' fonksiyonu, client nesnesinin 'text_to_speech' bölümündedir.
        audio = client.text_to_speech.generate(
            text=text,
            voice="Rachel", 
            model="eleven_multilingual_v2"
        )
        save(audio, SES_DOSYASI)
        success = True
        print(f"'{SES_DOSYASI}' dosyası başarıyla oluşturuldu.")
    except Exception as e:
        error_msg = str(e) # Hata mesajını yakalıyoruz
        print(f"ElevenLabs hatası: {error_msg}")
        success = False

    if success and os.path.exists(SES_DOSYASI):
        try:
            time.sleep(0.5)
            pygame.mixer.music.unload()
            pygame.mixer.music.load(SES_DOSYASI)
            pygame.mixer.music.play()
            while pygame.mixer.music.get_busy():
                time.sleep(0.1)
            print("Ses oynatma tamamlandı.")
        except Exception as e:
            error_msg = f"Pygame hatası: {e}"
            print(error_msg)
            success = False
        finally:
            if os.path.exists(SES_DOSYASI):
                 os.remove(SES_DOSYASI)
                 print(f"'{SES_DOSYASI}' dosyası silindi.")
    
    # İşlem sonucunu ana arayüz thread'ine güvenli bir şekilde gönderiyoruz.
    app_instance.root.after(0, app_instance.on_tts_finished, success, error_msg)


# Ana uygulama sınıfı
class SesliAsistanUygulamasi:
    def __init__(self, root):
        self.root = root
        self.root.title("Ses <-> Metin Dönüştürücü")
        self.root.geometry("600x480")
        self.root.resizable(False, False)
        
        pygame.mixer.init()
        self.tts_thread = None 

        self.BG_COLOR = "#2c3e50"
        self.TEXT_AREA_BG = "#34495e"
        self.BUTTON_BG = "#2980b9"
        self.BUTTON_HOVER_BG = "#3498db"
        self.TEXT_COLOR = "#ecf0f1"
        self.STATUS_INFO = "#5dade2"
        self.STATUS_SUCCESS = "#2ecc71"
        self.STATUS_WARN = "#f39c12"
        self.STATUS_ERROR = "#e74c3c"
        self.FONT_NORMAL = ("Helvetica", 12)
        self.FONT_BOLD = ("Helvetica", 12, "bold")
        self.FONT_TITLE = ("Helvetica", 20, "bold")

        self.root.configure(bg=self.BG_COLOR)
        self.root.protocol("WM_DELETE_WINDOW", self.on_closing)

        self.baslik_label = tk.Label(root, text="Sesli Asistan", font=self.FONT_TITLE, bg=self.BG_COLOR, fg=self.TEXT_COLOR)
        self.baslik_label.pack(side=tk.TOP, pady=(20, 10))

        alt_cerceve = tk.Frame(root, bg=self.BG_COLOR)
        alt_cerceve.pack(side=tk.BOTTOM, pady=(10, 20), fill=tk.X)

        self.durum_label = tk.Label(alt_cerceve, text="Başlamak için bir butona basın.", font=("Helvetica", 10), bg=self.BG_COLOR, fg=self.TEXT_COLOR)
        self.durum_label.pack(side=tk.BOTTOM, pady=(10, 0))

        buton_cerceve = tk.Frame(alt_cerceve, bg=self.BG_COLOR)
        buton_cerceve.pack()

        self.metin_alani = scrolledtext.ScrolledText(
            root, wrap=tk.WORD, font=self.FONT_NORMAL, bg=self.TEXT_AREA_BG, fg=self.TEXT_COLOR, 
            insertbackground=self.TEXT_COLOR, bd=0, highlightthickness=0, relief=tk.FLAT
        )
        self.metin_alani.pack(padx=25, pady=10, fill="both", expand=True)
        
        self.sesten_metne_buton = tk.Button(
            buton_cerceve, text="🎙️ Konuş", font=self.FONT_BOLD, command=self.sesten_metne_baslat, 
            bg=self.BUTTON_BG, fg=self.TEXT_COLOR, activebackground=self.BUTTON_HOVER_BG, 
            activeforeground=self.TEXT_COLOR, relief=tk.FLAT, padx=20, pady=10, cursor="hand2"
        )
        self.sesten_metne_buton.pack(side=tk.LEFT, padx=10)

        self.metinden_sese_buton = tk.Button(
            buton_cerceve, text="🔊 Oku", font=self.FONT_BOLD, command=self.metinden_sese_baslat, 
            bg=self.BUTTON_BG, fg=self.TEXT_COLOR, activebackground=self.BUTTON_HOVER_BG, 
            activeforeground=self.TEXT_COLOR, relief=tk.FLAT, padx=20, pady=10, cursor="hand2"
        )
        self.metinden_sese_buton.pack(side=tk.LEFT, padx=10)
        
        self.sesten_metne_buton.bind("<Enter>", self.on_button_enter)
        self.sesten_metne_buton.bind("<Leave>", self.on_button_leave)
        self.metinden_sese_buton.bind("<Enter>", self.on_button_enter)
        self.metinden_sese_buton.bind("<Leave>", self.on_button_leave)
    
    def on_button_enter(self, e):
        e.widget.config(background=self.BUTTON_HOVER_BG)

    def on_button_leave(self, e):
        e.widget.config(background=self.BUTTON_BG)
        
    def sesten_metne_baslat(self):
        threading.Thread(target=self.sesten_metne, daemon=True).start()
        
    def sesten_metne(self):
        self.sesten_metne_buton.config(state=tk.DISABLED)
        self.durum_label.config(text="Dinleniyor...", fg=self.STATUS_INFO)
        
        r = sr.Recognizer()
        with sr.Microphone() as source:
            r.adjust_for_ambient_noise(source)
            try:
                audio = r.listen(source, timeout=5, phrase_time_limit=10)
                self.durum_label.config(text="Ses işleniyor...", fg=self.STATUS_WARN)
                metin = r.recognize_google(audio, language='tr-TR')
                self.metin_alani.delete('1.0', tk.END)
                self.metin_alani.insert(tk.END, metin)
                self.durum_label.config(text="İşlem başarıyla tamamlandı!", fg=self.STATUS_SUCCESS)
            except sr.UnknownValueError:
                self.durum_label.config(text="Ne dediğinizi anlayamadım.", fg=self.STATUS_ERROR)
            except sr.RequestError:
                self.durum_label.config(text="Servise ulaşılamadı. İnternet bağlantınızı kontrol edin.", fg=self.STATUS_ERROR)
            except sr.WaitTimeoutError:
                self.durum_label.config(text="Zaman aşımı. Lütfen tekrar deneyin.", fg=self.STATUS_ERROR)
            finally:
                self.sesten_metne_buton.config(state=tk.NORMAL)

    def metinden_sese_baslat(self):
        if self.tts_thread and self.tts_thread.is_alive():
            self.durum_label.config(text="Önceki seslendirmenin bitmesini bekleyin.", fg=self.STATUS_WARN)
            return

        metin = self.metin_alani.get("1.0", tk.END).strip()
        if not metin:
            self.durum_label.config(text="Lütfen seslendirmek için bir metin girin.", fg=self.STATUS_ERROR)
            return

        self.metinden_sese_buton.config(state=tk.DISABLED)
        self.durum_label.config(text="Ses oluşturuluyor...", fg=self.STATUS_INFO)
        
        self.tts_thread = threading.Thread(target=speak_thread_target, args=(self, metin,), daemon=True)
        self.tts_thread.start()
        
    def on_tts_finished(self, success, error_message):
        """
        Bu fonksiyon, seslendirme thread'i bittiğinde çağrılır.
        Arayüzü güvenli bir şekilde günceller.
        """
        self.metinden_sese_buton.config(state=tk.NORMAL)
        if success:
            self.durum_label.config(text="İşlem tamamlandı.", fg=self.STATUS_SUCCESS)
        else:
            # Hata mesajını arayüzde gösteriyoruz
            self.durum_label.config(text=f"Hata: {error_message}", fg=self.STATUS_ERROR)
    
    def on_closing(self):
        """Pencere kapatıldığında çağrılır ve kaynakları temizler."""
        print("Uygulama kapatılıyor, pygame kaynakları serbest bırakılıyor.")
        pygame.quit()
        self.root.destroy()

if __name__ == "__main__":
    root = tk.Tk()
    app = SesliAsistanUygulamasi(root)
    root.mainloop()

