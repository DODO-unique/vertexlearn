import bcrypt
import getpass
import pyperclip

password = getpass.getpass("Enter password: ")

hashed = bcrypt.hashpw(
    password.encode("utf-8"),
    bcrypt.gensalt(rounds=12)
).decode("utf-8")

pyperclip.copy(hashed)

print("\nBcrypt hash generated and copied to clipboard!")