THE DARKER SKY JUKEBOX 1.1
==========================

A small Windows program for players of the browser game The Darker Sky.
You paste a YouTube link, it saves the sound of that video in a folder, and
the game can play it from there. You do not need it to play the game.


THE SHORT ANSWER: IS IT SAFE?
-----------------------------
It is made to do one job and nothing else. All of its code is in the folder
"source", in one file you can open in Notepad, so you don't have to take our
word for it.

What we can't claim:
 - No outside expert has checked it.
 - The code was written with the help of an AI (Claude).
 - It is not signed. A signature costs money every year, so Windows warns you
   that it doesn't know the program. That warning is normal here, but it also
   means Windows can't vouch for it.
Only use a copy you got from the maker of the game. If you have doubts, don't
run it. An MP3 you already own works in the game just as well.


WHAT IT CAN REACH ON YOUR PC
----------------------------
It runs with your own rights, like any normal program you open. So, like any
normal program, it COULD reach the files you can reach. It does not ask for
administrator rights. This is what it really does:

It reads
 - the link you paste
 - your clipboard, once, when it opens: if there is a YouTube link on it, the
   link is filled in for you. Anything else is ignored. It is not saved or sent
 - the name of the music folder you chose

It writes
 - songs, in  Music\Darker Sky Music  or the folder you chose
 - its helpers, what those remember, this text, and two small notes (your folder,
   the day of the last update), in  %LOCALAPPDATA%\Darker Sky Jukebox
 - while it works, yt-dlp unpacks itself in the Temp folder of Windows and
   cleans that up when it is done

It does NOT
 - start with Windows, or keep running after you close it
 - change Windows settings or the registry
 - look through your files, or read passwords, cookies or browser data
 - ask for a login
 - send statistics or anything about you to the maker of the game


WHAT IT GETS FROM THE INTERNET
------------------------------
The first time you download a song it gets two free helpers, about 70 MB, from
the people who make them:

 yt-dlp   github.com/yt-dlp/yt-dlp    gets the sound from YouTube
 Deno     github.com/denoland/deno    yt-dlp needs it to talk to YouTube

Each one is compared with the fingerprint (SHA-256) its makers publish next to
it. If it does not match, it is thrown away. That protects against a damaged
download. It is no help if the makers' own page were ever broken into.

These helpers are programs made by others. They are well known and their code is
public, but we did not write or check them, and they run with your rights too.

It connects to
 - github.com and its download servers: for the helpers. yt-dlp looks there for
   a newer version of itself about every 4 days, and when a song fails
 - youtube.com and the Google servers behind it: for the song

Those sites see your internet address, as with any page you visit.


IS DOWNLOADING FROM YOUTUBE ALLOWED?
------------------------------------
YouTube's rules do not allow downloading videos unless YouTube or the owner
says so, and most music belongs to somebody. Use it for songs you may have: your
own, free ones, or ones you have permission for. What you download is up to you.
This program has nothing to do with YouTube or Google.


HOW TO USE IT
-------------
 1. Open "Darker Sky Jukebox.exe". If Windows warns you and you trust this copy:
    More info, Run anyway.
 2. Paste a YouTube link and press Download.
 3. In the game, in Chrome or Edge: Settings, Sound, Your song. Click "Choose
    music folder" and pick the same folder. After a new song, press refresh.

Songs are saved as M4A (sometimes WEBM or MP4). Live videos and anything longer
than an hour are refused. In a game with friends, the host's song is sent to
them if it is smaller than 25 MB.


HOW TO REMOVE IT
----------------
 1. Close it and delete "Darker Sky Jukebox.exe".
 2. Press Windows + R, type  %LOCALAPPDATA%  and press Enter. Delete the folder
    "Darker Sky Jukebox".
 3. Delete the songs too if you want: Music\Darker Sky Music.
Nothing else stays behind.


CHECK IT OR BUILD IT YOURSELF
-----------------------------
 source\Jukebox.cs                all the code
 source\build-it-yourself.cmd     makes the program from that code, with the
                                  compiler that is already in Windows
You can also let virustotal.com look at the program. One or two warnings from
small scanners are common for new unsigned programs. Many, or one from a big
name, is a reason not to run it.


It comes as it is, without any guarantee.
yt-dlp and Deno belong to their makers and have their own licences.
