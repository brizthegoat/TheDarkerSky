/* The Darker Sky Jukebox: paste a YouTube link, get the song in the game's music folder.
   What it does, all of it:
     1. makes the folder  Music\Darker Sky Music  (or uses the one you chose)
     2. the first time, gets two helpers from their own makers and checks them against the makers' fingerprints:
          yt-dlp  from github.com/yt-dlp/yt-dlp     fetches the sound
          Deno    from github.com/denoland/deno     yt-dlp needs it to talk to YouTube
        They go into  %LOCALAPPDATA%\Darker Sky Jukebox
     3. asks yt-dlp for the sound of the one video you pasted
   It sends nothing about you to the maker of the game and changes nothing else on your computer. More in README.txt. To remove it: delete this program and that folder */
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("The Darker Sky Jukebox")]
[assembly: AssemblyProduct("The Darker Sky Jukebox")]
[assembly: AssemblyVersion("1.1.0.0")]

/* ---------- the work, without any window ---------- */
static class Fetch {
  public static readonly string Home = Path.Combine(
    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Darker Sky Jukebox");
  static readonly string Ytdlp = Path.Combine(Home, "yt-dlp.exe"), Deno = Path.Combine(Home, "deno.exe");
  const string YtFrom = "https://github.com/yt-dlp/yt-dlp/releases/latest/download/";
  const string DenoFrom = "https://github.com/denoland/deno/releases/latest/download/deno-x86_64-pc-windows-msvc.zip";
  public static Process Running;
  public static bool Closing;

  /* only the video itself, whatever else is in the link. Null: not a YouTube video */
  public static string Video(string text) {
    Uri u;
    text = (text ?? "").Trim();
    if (text.StartsWith("www.") || text.StartsWith("youtu")) text = "https://" + text;
    if (!Uri.TryCreate(text, UriKind.Absolute, out u) || !u.Scheme.StartsWith("http")) return null;
    string h = Regex.Replace(u.Host.ToLowerInvariant(), @"^(www|m|music)\.", ""), id = null;
    if (h == "youtu.be") id = u.AbsolutePath.Trim('/');
    else if (h == "youtube.com") {
      Match m = Regex.Match(u.Query, @"[?&]v=([\w-]{11})(?:&|$)");
      if (!m.Success) m = Regex.Match(u.AbsolutePath, @"^/(?:shorts|embed|live)/([\w-]{11})/?$");
      if (m.Success) id = m.Groups[1].Value;
    }
    return id != null && Regex.IsMatch(id, @"^[\w-]{11}$") ? "https://www.youtube.com/watch?v=" + id : null;
  }
  static string Hash(string file) {
    using (var sha = SHA256.Create()) using (var f = File.OpenRead(file))
      return BitConverter.ToString(sha.ComputeHash(f)).Replace("-", "").ToLowerInvariant();
  }
  static HttpWebResponse Ask(string url) {
    var q = (HttpWebRequest)WebRequest.Create(url);
    q.UserAgent = "DarkerSkyJukebox";
    q.Timeout = q.ReadWriteTimeout = 30000;
    return (HttpWebResponse)q.GetResponse();
  }
  static string Text(string url) {
    using (var r = Ask(url)) using (var s = new StreamReader(r.GetResponseStream())) return s.ReadToEnd();
  }
  /* into a .part file, and only kept when its fingerprint is the one the makers publish */
  static string Get(string url, string to, string sums, string line, Action<double> how) {
    string part = to + ".part", want = null;
    foreach (string l in Text(sums).Split('\n'))
      if (line == null || l.TrimEnd().EndsWith(" " + line)) {
        Match m = Regex.Match(l, @"\b[0-9a-fA-F]{64}\b");
        if (m.Success) { want = m.Value.ToLowerInvariant(); break; }
      }
    if (want == null) throw new Exception("The fingerprint of a helper is missing. Try again later.");
    using (var r = Ask(url)) using (var from = r.GetResponseStream()) using (var f = File.Create(part)) {
      var b = new byte[65536];
      long n = 0;
      for (int k; (k = from.Read(b, 0, b.Length)) > 0; ) {
        if (Closing) throw new OperationCanceledException();
        f.Write(b, 0, k);
        n += k;
        if (r.ContentLength > 0) how((double)n / r.ContentLength);
      }
    }
    if (Hash(part) != want) { File.Delete(part); throw new Exception("A helper arrived damaged, so it was thrown away. Try again."); }
    return part;
  }
  static void Move(string from, string to) { File.Delete(to); File.Move(from, to); }
  /* say(words, how far from 0 to 1, or -1 when nobody knows) */
  static void Helpers(Action<string, double> say) {
    Directory.CreateDirectory(Home);
    if (!File.Exists(Ytdlp)) {
      const string s = "First time only: getting yt-dlp (1 of 2)";
      say(s, 0);
      Move(Get(YtFrom + "yt-dlp.exe", Ytdlp, YtFrom + "SHA2-256SUMS", "yt-dlp.exe", p => say(s, p)), Ytdlp);
    }
    if (!File.Exists(Deno)) {
      const string s = "First time only: getting Deno (2 of 2)";
      say(s, 0);
      string zip = Get(DenoFrom, Path.Combine(Home, "deno.zip"), DenoFrom + ".sha256sum", null, p => say(s, p)), half = Deno + ".part";
      say("Unpacking", -1);
      using (var z = ZipFile.OpenRead(zip)) z.GetEntry("deno.exe").ExtractToFile(half, true);
      Move(half, Deno);
      File.Delete(zip);
    }
  }
  static string Q(string s) { return "\"" + s.Replace("\"", "").TrimEnd('\\') + "\""; }
  static int Run(string args, Action<string> line) {
    var i = new ProcessStartInfo(Ytdlp, args) {
      UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true,
      StandardOutputEncoding = Encoding.UTF8, StandardErrorEncoding = Encoding.UTF8, WorkingDirectory = Home };
    i.EnvironmentVariables["PYTHONIOENCODING"] = "utf-8";
    /* the helpers keep what they remember in our folder too, and Deno does not look for news */
    i.EnvironmentVariables["DENO_DIR"] = Path.Combine(Home, "cache", "deno");
    i.EnvironmentVariables["DENO_NO_UPDATE_CHECK"] = "1";
    using (var p = new Process { StartInfo = i }) {
      DataReceivedEventHandler on = (o, e) => { if (e.Data != null) lock (i) line(e.Data); };
      p.OutputDataReceived += on;
      p.ErrorDataReceived += on;
      p.Start();
      Running = p;
      p.BeginOutputReadLine();
      p.BeginErrorReadLine();
      p.WaitForExit();
      Running = null;
      return p.ExitCode;
    }
  }
  /* YouTube changes often, and only the newest yt-dlp keeps up */
  static void Update() {
    Run("--ignore-config -U", l => { });
    try { File.WriteAllText(Path.Combine(Home, "updated.txt"), DateTime.UtcNow.ToString("o")); } catch (IOException) { }
  }
  static bool Old() {
    string f = Path.Combine(Home, "updated.txt");
    return DateTime.UtcNow - File.GetLastWriteTimeUtc(File.Exists(f) ? f : Ytdlp) > TimeSpan.FromDays(4);
  }
  static string Once(string video, string folder, Action<string, double> say, out string error) {
    string file = null, bad = null;
    bool skipped = false;
    Run("--ignore-config --no-playlist --newline --color never --encoding utf-8 --windows-filenames --no-mtime --fixup never" +
      " --js-runtimes " + Q("deno:" + Deno) + " --cache-dir " + Q(Path.Combine(Home, "cache", "yt-dlp")) +
      " -f \"bestaudio[ext=m4a]/bestaudio[ext=webm]/best[ext=mp4]\" --match-filters \"!is_live & duration<?3600\"" +
      " -P " + Q(folder) + " -o \"%(title).90s.%(ext)s\" --progress --progress-template \"download:HOW %(progress._percent_str)s\"" +
      " --print \"before_dl:NAME %(title)s\" --print \"after_move:FILE %(filepath)s\" --no-simulate -- " + Q(video), l => {
        double p;
        if (l.StartsWith("FILE ")) file = l.Substring(5);
        else if (l.StartsWith("NAME ")) say("Recording: " + l.Substring(5), 0);
        else if (l.StartsWith("ERROR")) bad = l;
        else if (l.Contains("does not pass filter")) skipped = true;
        else if (l.StartsWith("HOW ") && double.TryParse(l.Substring(4).Trim().TrimEnd('%'), NumberStyles.Float, CultureInfo.InvariantCulture, out p)) say(null, p / 100);
      });
    error = skipped ? "That one is live or longer than an hour. Pick a song." : bad;
    return file != null && File.Exists(file) ? file : null;
  }
  static string Plain(string e) {
    if (e == null) return "YouTube did not give the song. Try again in a minute.";
    if (Regex.IsMatch(e, "private|unavailable|removed|not available", RegexOptions.IgnoreCase)) return "That video is private, gone, or not for your country.";
    if (Regex.IsMatch(e, "sign in|age", RegexOptions.IgnoreCase) && e.Contains("ign in")) return "YouTube wants a login for that video. Try another upload of the song.";
    if (Regex.IsMatch(e, "getaddrinfo|resolve|timed out|urlopen|connection", RegexOptions.IgnoreCase)) return "No connection to YouTube. Check your internet.";
    e = Regex.Replace(e, @"^ERROR:\s*(\[[^\]]*\]\s*)?([\w-]{11}:\s*)?", "");
    return e.Length > 150 ? e.Substring(0, 150) + "..." : e;
  }
  /* gives the name of the new file, or throws with words for a person */
  public static string Song(string video, string folder, Action<string, double> say) {
    string error;
    Directory.CreateDirectory(folder);
    Helpers(say);
    bool fresh = Old();
    if (fresh) { say("Looking for a newer yt-dlp", -1); Update(); }
    say("Tuning in", -1);
    string f = Once(video, folder, say, out error);
    if (f == null && !fresh && !Closing && (error == null || error.StartsWith("ERROR"))) {
      say("That did not work. Updating and trying once more", -1);
      Update();
      f = Once(video, folder, say, out error);
    }
    if (f == null) throw new Exception(error != null && !error.StartsWith("ERROR") ? error : Plain(error));
    return f;
  }
}

/* ---------- the window ---------- */
class Key : Button {
  public Font Words;
  public bool Main;
  bool over;
  protected override void OnMouseEnter(EventArgs e) { over = true; Invalidate(); base.OnMouseEnter(e); }
  protected override void OnMouseLeave(EventArgs e) { over = false; Invalidate(); base.OnMouseLeave(e); }
  protected override void OnPaint(PaintEventArgs e) {
    bool lit = Enabled && (over || Focused && !Main);
    Color back = !Enabled ? Jukebox.Slate : over ? Jukebox.Bone : Main ? Jukebox.Ember : Jukebox.Slate,
      ink = !Enabled ? Jukebox.Edge : over || Main ? Jukebox.Night : Jukebox.Bone;
    e.Graphics.Clear(back);
    e.Graphics.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;
    if (!Main) using (var p = new Pen(lit ? Jukebox.Ember : Jukebox.Edge)) e.Graphics.DrawRectangle(p, 0, 0, Width - 1, Height - 1);
    using (var b = new SolidBrush(ink)) using (var f = new StringFormat { Alignment = StringAlignment.Center, LineAlignment = StringAlignment.Center })
      e.Graphics.DrawString(Text, Words, b, new RectangleF(0, 1, Width, Height), f);
  }
}
class Jukebox : Form {
  public static readonly Color Night = Color.FromArgb(11, 16, 19), Slate = Color.FromArgb(26, 35, 39), Fog = Color.FromArgb(163, 177, 181),
    Bone = Color.FromArgb(230, 232, 225), Ember = Color.FromArgb(232, 130, 63), Edge = Color.FromArgb(70, 84, 91);
  readonly float k;
  readonly Font text, small;
  readonly Image back;
  readonly TextBox link;
  readonly Button go, open, change, read;
  readonly System.Windows.Forms.Timer clock = new System.Windows.Forms.Timer { Interval = 60 };
  static readonly string Settings = Path.Combine(Fetch.Home, "folder.txt");
  string folder, words = "Paste a YouTube link and press Download.";
  double far = -2;
  bool busy, bad;
  int glow, beat;

  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr SendMessage(IntPtr h, int m, IntPtr w, string l);
  int S(double n) { return (int)Math.Round(n * k); }
  static Stream Inside(string n) { return Assembly.GetExecutingAssembly().GetManifestResourceStream(n); }
  Key Add(string t, int x, int y, int w, int h, bool main) {
    var b = new Key { Text = t, Bounds = new Rectangle(S(x), S(y), S(w), S(h)), Words = main ? text : small, Main = main, Cursor = Cursors.Hand };
    Controls.Add(b);
    return b;
  }
  public Jukebox() {
    using (var g = Graphics.FromHwnd(IntPtr.Zero)) k = g.DpiX / 96f;
    text = new Font("Segoe UI Semibold", S(17), GraphicsUnit.Pixel);
    small = new Font("Segoe UI", S(14), GraphicsUnit.Pixel);
    back = Image.FromStream(Inside("back.jpg"));
    Text = "The Darker Sky Jukebox";
    try { Icon = new Icon(Inside("icon.ico")); } catch (Exception) { }
    AutoScaleMode = AutoScaleMode.None;
    ClientSize = new Size(S(720), S(400));
    FormBorderStyle = FormBorderStyle.FixedSingle;
    MaximizeBox = false;
    StartPosition = FormStartPosition.CenterScreen;
    BackColor = Night;
    DoubleBuffered = true;
    link = new TextBox { Bounds = new Rectangle(S(44), S(167), S(486), S(28)), BorderStyle = BorderStyle.None, BackColor = Slate, ForeColor = Bone, Font = new Font("Segoe UI", S(17), GraphicsUnit.Pixel), MaxLength = 500 };
    Controls.Add(link);
    go = Add("Download", 560, 156, 128, 46, true);
    open = Add("Open folder", 440, 336, 120, 36, false);
    change = Add("Change", 568, 336, 120, 36, false);
    read = Add("Read me", 588, 92, 100, 32, false);
    read.Click += (o, e) => {
      try {
        string f = Path.Combine(Fetch.Home, "README.txt");
        Directory.CreateDirectory(Fetch.Home);
        using (var s = Inside("README.txt")) using (var to = File.Create(f)) s.CopyTo(to);
        Process.Start("notepad.exe", "\"" + f + "\"");
      } catch (Exception x) { Say(x.Message, -2, true); }
    };
    AcceptButton = go;
    go.Click += (o, e) => Start();
    open.Click += (o, e) => { try { Directory.CreateDirectory(folder); Process.Start("explorer.exe", "\"" + folder + "\""); } catch (Exception x) { Say(x.Message, -2, true); } };
    change.Click += (o, e) => Change();
    clock.Tick += (o, e) => { beat++; if (glow > 0) glow--; Invalidate(); };
    string was = null;
    try { was = File.ReadAllText(Settings).Trim(); } catch (Exception) { }
    folder = !string.IsNullOrEmpty(was) && Directory.Exists(was) ? was
      : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyMusic), "Darker Sky Music");
    try { Directory.CreateDirectory(folder); } catch (Exception) { }
    Shown += (o, e) => {
      try { SendMessage(link.Handle, 0x1501, (IntPtr)1, "https://www.youtube.com/watch?v=..."); } catch (Exception) { }
      try { string c = Clipboard.GetText(); if (Fetch.Video(c) != null) link.Text = c.Trim(); } catch (Exception) { }
      link.Focus();
    };
    FormClosing += (o, e) => {
      Fetch.Closing = true;
      try { var p = Fetch.Running; if (p != null) p.Kill(); } catch (Exception) { }
    };
  }
  void Change() {
    using (var d = new FolderBrowserDialog { Description = "The music folder of the game", SelectedPath = folder }) {
      if (d.ShowDialog(this) != DialogResult.OK) return;
      folder = d.SelectedPath;
      try { Directory.CreateDirectory(Fetch.Home); File.WriteAllText(Settings, folder); } catch (Exception) { }
      Say("Songs go there from now on. Choose the same folder in the game.", -2, false);
    }
  }
  void Say(string w, double f, bool wrong) {
    if (w != null) words = w;
    far = f;
    bad = wrong;
    clock.Enabled = busy || glow > 0;
    Invalidate();
  }
  void OnWindow(Action a) { try { if (!Fetch.Closing) BeginInvoke(a); } catch (InvalidOperationException) { } }
  void Start() {
    if (busy) return;
    string v = Fetch.Video(link.Text), to = folder;
    if (v == null) { Say("That is not a link to a YouTube video.", -2, true); return; }
    busy = true;
    go.Enabled = change.Enabled = false;
    Say("Tuning in", -1, false);
    new Thread(() => {
      string file = null, wrong = null;
      try { file = Fetch.Song(v, to, (w, f) => OnWindow(() => Say(w, f, false))); }
      catch (WebException) { wrong = "Could not get the helpers. Check your internet, and try again."; }
      catch (System.ComponentModel.Win32Exception) { wrong = "Windows did not let a helper start. Your virus scanner may have stopped it."; }
      catch (Exception e) { wrong = e.Message; }
      OnWindow(() => {
        busy = false;
        go.Enabled = change.Enabled = true;
        if (file != null) { link.Clear(); glow = 90; }
        Say(file != null ? "On the shelf: " + Path.GetFileNameWithoutExtension(file) + ". Now press refresh in the game." : wrong, file != null ? 1 : -2, file == null);
      });
    }) { IsBackground = true }.Start();
  }
  /* two red eyes in the dark next to the title. They light up when a song is in */
  void Eye(Graphics g, int x, int y, int a) {
    using (var p = new GraphicsPath()) {
      p.AddEllipse(S(x - 16), S(y - 16), S(32), S(32));
      using (var b = new PathGradientBrush(p) { CenterColor = Color.FromArgb(a, 255, 42, 20), SurroundColors = new[] { Color.FromArgb(0, 255, 42, 20) } }) g.FillPath(b, p);
    }
    using (var b = new SolidBrush(Color.FromArgb(Math.Min(255, a + 60), 255, 70, 40))) g.FillEllipse(b, S(x - 3), S(y - 3), S(6), S(6));
  }
  protected override void OnPaint(PaintEventArgs e) {
    var g = e.Graphics;
    g.SmoothingMode = SmoothingMode.AntiAlias;
    g.InterpolationMode = InterpolationMode.HighQualityBilinear;
    g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;
    /* the title is part of the picture, in the letters of the game */
    g.DrawImage(back, 0, 0, ClientSize.Width, S(400));
    using (var bone = new SolidBrush(Bone)) using (var fog = new SolidBrush(Fog)) using (var ember = new SolidBrush(Ember))
    using (var slate = new SolidBrush(Slate)) using (var line = new Pen(Edge)) using (var cut = new StringFormat { Trimming = StringTrimming.EllipsisCharacter, FormatFlags = StringFormatFlags.LineLimit }) {
      Eye(g, 640, 62, glow > 0 ? 220 : 70);
      Eye(g, 666, 62, glow > 0 ? 220 : 70);
      g.FillRectangle(slate, S(32), S(156), S(516), S(46));
      g.DrawRectangle(line, S(32), S(156), S(516), S(46));
      using (var b = new SolidBrush(bad ? Color.FromArgb(255, 150, 120) : Bone)) g.DrawString(words, text, b, new RectangleF(S(30), S(216), S(660), S(52)), cut);
      if (far > -2) {
        g.FillRectangle(slate, S(32), S(276), S(656), S(5));
        float w = S(656);
        if (far < 0) g.FillRectangle(ember, S(32) + w * 0.8f * (float)(0.5 - 0.5 * Math.Cos(beat * 0.08)), S(276), w * 0.2f, S(5));
        else g.FillRectangle(ember, S(32), S(276), w * (float)Math.Min(1, far), S(5));
      }
      g.DrawString("Songs go to", small, fog, S(30), S(332));
      using (var path = new StringFormat { Trimming = StringTrimming.EllipsisPath, FormatFlags = StringFormatFlags.NoWrap }) g.DrawString(folder, small, bone, new RectangleF(S(30), S(352), S(400), S(26)), path);
    }
  }
  [STAThread]
  static void Main() {
    bool first;
    using (new Mutex(true, "DarkerSkyJukebox", out first)) {
      if (!first) { MessageBox.Show("The jukebox is already open.", "The Darker Sky Jukebox"); return; }
      ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072;
      try { SetProcessDPIAware(); } catch (Exception) { }
      Application.EnableVisualStyles();
      Application.SetCompatibleTextRenderingDefault(true);
      Application.Run(new Jukebox());
    }
  }
}
