@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
set GIT_EDITOR=true

title Steam 汉化补丁角标 - 推送
echo 当前目录：%cd%
if not exist ".git" goto nodir

echo.
echo === 1/3 拉取远端（rebase） ===
git pull --rebase
if errorlevel 1 (
    if exist ".git\rebase-merge" goto resolve
    if exist ".git\rebase-apply" goto resolve
    goto fail_pull
)
goto push

:resolve
if not exist ".git\rebase-merge" if not exist ".git\rebase-apply" goto push
echo.
echo === 有冲突：数据取远端，表格/统计图/名字重新生成 ===
git checkout --ours -- data 2>nul
python pipeline\fetch_names.py
python pipeline\gen_test_records.py || goto fail_gen
python pipeline\gen_records_summary.py || goto fail_gen
python pipeline\generate_stats.py || goto fail_gen
python pipeline\check_docs.py || goto fail_gen
git add -A || goto fail_gen
git rebase --continue || goto fail_gen
goto resolve

:push
echo.
echo === 2/3 校验文档数字 ===
python pipeline\check_docs.py || goto fail_check

echo.
echo === 3/3 推送 ===
git push || goto fail_push

echo.
echo 完成。
git log --oneline -3
pause
exit /b 0

:nodir
echo 这里不是 git 仓库，检查是不是放错目录了。
pause
exit /b 1

:fail_pull
echo.
echo 拉取失败（不是 rebase 冲突）。把上面的输出发我。
pause
exit /b 1

:fail_gen
echo.
echo 生成或 rebase --continue 失败。把上面的输出发我。
pause
exit /b 1

:fail_check
echo.
echo 文档数字校验没过（见上面列出的差异），先别推。
pause
exit /b 1

:fail_push
echo.
echo 推送失败。把上面的输出发我。
pause
exit /b 1
