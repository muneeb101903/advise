# Matador Advise — setup guide

CSUN Computer Science advisement app for the COMP 539 "AI Project: Advisement Server".
It is served at **http://advise.muhammad.edu/** from the Ubuntu VM (10.166.161.61).

## What's in this folder

| File | What it is |
|---|---|
| `index.html`, `style.css` | The web page |
| `data.js` | CS degree requirements, prerequisites, GE plans, elective tracks (from the CSUN catalog) |
| `logic.js` | DPR parser, progress checks, "what's next", semester planner |
| `ui.js` | The page's tabs and buttons |
| `setup-dns.sh` | Adds the `advise` A record to BIND and reloads it |
| `install.sh` | Copies the app to `/var/www/advise` and adds the Apache site |

No database, no server code: Apache just serves the files, and everything runs in the browser.

## Setup (on the Ubuntu VM, about 5 minutes)

### 1. Get the files onto the VM
Download `advise.zip` in the Ubuntu VM's browser, then in a terminal:
```bash
cd ~/Downloads
rm -rf advise
unzip advise.zip
cd advise
```

### 2. Add the DNS record
```bash
sudo bash setup-dns.sh muhammad.edu 10.166.161.61
```
It backs up the zone file, adds `advise IN A 10.166.161.61`, raises the serial, checks the zone and reloads BIND.
The last line should say `advise.muhammad.edu has address 10.166.161.61`.

Doing it by hand instead: `sudo nano /var/cache/bind/db.muhammad.edu`, add `advise  IN  A  10.166.161.61`
at the bottom (start of the line), raise the serial by 1, then
`sudo named-checkzone muhammad.edu /var/cache/bind/db.muhammad.edu && sudo rndc reload`.

### 3. Install the web app
```bash
sudo bash install.sh muhammad.edu
```
It copies the files to `/var/www/advise`, creates `/etc/apache2/sites-available/advise.conf`
(a virtual host for `advise.muhammad.edu`), enables it and reloads Apache. Zen Cart on `www` is not affected.

### 4. Test
```bash
host advise.muhammad.edu 10.166.161.61
curl -s -H 'Host: advise.muhammad.edu' http://127.0.0.1/ | grep -o '<title>.*</title>'
```
Then open **http://advise.muhammad.edu/** in a browser and click **Try a sample student**.

## Using it
1. **My record**: on the uAchieve DPR page press Ctrl+A, Ctrl+C, paste into the box, click **Read my DPR**
   (a PDF's text works too). GE areas marked MET on the DPR are ticked automatically.
2. **Progress**: units, major requirements, senior electives and GE at a glance.
3. **Next semester**: courses you can take now, most important first; locked ones show what's missing.
4. **Plan to graduate**: semester-by-semester plan and graduation term.
5. **Prerequisite map** and **Electives by career**.

Privacy: the DPR never leaves the browser; it's saved only in that browser's local storage ("Start over" erases it).

## Updating later
Unzip the new version and run `sudo bash install.sh muhammad.edu` again (it just overwrites the files).

## Troubleshooting
| Problem | Fix |
|---|---|
| Browser shows the Zen Cart store instead | `sudo a2ensite advise.conf && sudo systemctl reload apache2`; check `apache2ctl -S` lists `advise.muhammad.edu` |
| `advise.muhammad.edu` doesn't resolve | Re-run step 2; check the line in the zone file has no leading space and the serial went up |
| `/etc/hosts` still forces `www` to one VM | Irrelevant to `advise`, but remove any old override lines when done |
| Page loads but is blank | `ls /var/www/advise` should list 5 files; re-run `install.sh` |
| Apache error | `sudo tail /var/log/apache2/advise_error.log` |
