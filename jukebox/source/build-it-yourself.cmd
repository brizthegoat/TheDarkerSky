@echo off
rem Makes the program from Jukebox.cs with the compiler that is part of every Windows
cd /d "%~dp0"
"%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /optimize+ /win32icon:icon.ico "/out:Darker Sky Jukebox.exe" /r:System.dll,System.Core.dll,System.Drawing.dll,System.Windows.Forms.dll,System.IO.Compression.dll,System.IO.Compression.FileSystem.dll /resource:back.jpg,back.jpg /resource:icon.ico,icon.ico /resource:..\README.txt,README.txt Jukebox.cs
pause
