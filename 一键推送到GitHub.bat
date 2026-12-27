@echo off
chcp 936 >nul
echo ========================================================
echo   阴盘奇门遁甲 (qm-gemini) 一键推送到 GitHub
echo ========================================================
echo.
git add .
git commit -m "feat: complete qm-gemini release with yinpan engine, 3x3 grid, AI master, export HTML, push-to-author"
git push -u origin main
echo.
echo ========================================================
echo   推送完成！Cloudflare Pages 将自动构建上线！
echo ========================================================
pause
