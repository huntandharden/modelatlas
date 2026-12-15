// Minimal offline launcher for the browser edition. No PATH search or hardware probe.
package main

import (
	"crypto/sha256"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
)

var expected string

func main() {
	exe, err := os.Executable()
	if err != nil {
		os.Exit(2)
	}
	page := filepath.Join(filepath.Dir(exe), "..", "Resources", "Model-Atlasi.html")
	st, err := os.Lstat(page)
	if err != nil || !st.Mode().IsRegular() || st.Size() > 2000000 {
		os.Exit(3)
	}
	file, err := os.Open(page)
	if err != nil {
		os.Exit(4)
	}
	hash := sha256.New()
	_, err = io.Copy(hash, file)
	file.Close()
	if err != nil || fmt.Sprintf("%x", hash.Sum(nil)) != expected {
		os.Exit(5)
	}
	if len(os.Args) == 2 && os.Args[1] == "--check" {
		return
	}
	if err = exec.Command("/usr/bin/open", page).Run(); err != nil {
		os.Exit(6)
	}
}
