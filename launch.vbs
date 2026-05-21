Set WshShell = CreateObject("WScript.Shell")
' Run node server.js with WindowStyle 0 (Hidden)
WshShell.Run "node server.js", 0
WScript.Sleep 1000
' Open the default browser
WshShell.Run "http://localhost:3001"
