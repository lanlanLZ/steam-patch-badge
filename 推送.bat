@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
set GIT_EDITOR=true

title Steam Patch Badge - push
echo cwd: %cd%
if not exist ".git" goto nodir

echo.
echo === 1/3 pull --rebase ===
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
echo === conflict: rebuild data and docs, then continue ===
git checkout --theirs -- data 2>nul
python pipeline\fetch_names.py
python pipeline\build_data.py || goto fail_gen
python pipeline\gen_test_records.py || goto fail_gen
python pipeline\gen_records_summary.py || goto fail_gen
python pipeline\generate_stats.py || goto fail_gen
python pipeline\check_docs.py || goto fail_gen
git add -A || goto fail_gen
git rebase --continue || goto fail_gen
goto resolve

:push
echo.
echo === 2/3 check docs ===
python pipeline\check_docs.py || goto fail_check

echo.
echo === 3/3 push ===
git push || goto fail_push

echo.
echo done.
git log --oneline -3
pause
exit /b 0

:nodir
echo not a git repo, check the folder.
pause
exit /b 1

:fail_pull
echo.
echo pull failed (not a rebase conflict). send me the output above.
pause
exit /b 1

:fail_gen
echo.
echo rebuild or rebase --continue failed. send me the output above.
pause
exit /b 1

:fail_check
echo.
echo doc check failed, see the diff above. do not push yet.
pause
exit /b 1

:fail_push
echo.
echo push failed. send me the output above.
pause
exit /b 1
