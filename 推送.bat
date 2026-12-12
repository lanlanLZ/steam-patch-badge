@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
set GIT_EDITOR=true

echo === 1/3 拉取远端（rebase） ===
git pull --rebase
if errorlevel 1 (
    if exist ".git\rebase-merge" goto resolve
    if exist ".git\rebase-apply" goto resolve
    echo.
    echo pull 失败（不是冲突，可能是网络或凭据），把上面输出发我。
    pause
    exit /b 1
)
goto push

:resolve
if not exist ".git\rebase-merge" if not exist ".git\rebase-apply" goto push
echo.
echo === 有冲突：重跑生成物并继续 ===
python pipeline\gen_test_records.py
python pipeline\gen_records_summary.py
python pipeline\generate_stats.py
if errorlevel 1 (
    echo 生成失败，先解决上面的报错再重跑本脚本。
    pause
    exit /b 1
)
git add -A
git rebase --continue
goto resolve

:push
echo.
echo === 2/3 校验文档数字 ===
python pipeline\check_docs.py
if errorlevel 1 (
    echo 文档数字对不上，按提示改完再跑一次本脚本。
    pause
    exit /b 1
)

echo.
echo === 3/3 推送 ===
git push
if errorlevel 1 (
    echo 推送失败：把上面输出发我（常见是 token 过期）。
    pause
    exit /b 1
)

git log --oneline -3
git status -sb
echo.
echo 完成。
pause
