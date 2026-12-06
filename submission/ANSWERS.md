# Submission answers (command + actual output)

## Question 1 – githubrepo

```
Command:
curl -s https://api.github.com/repos/Enkland/expressBookReviews | jq '.parent.full_name'

Output:
"ibm-developer-skills-network/expressBookReviews"


Command:
curl -s https://api.github.com/repos/Enkland/expressBookReviews | jq '{full_name: .full_name, owner: .owner.login, fork: .fork, parent: .parent.full_name}'

Output:
{
  "full_name": "Enkland/expressBookReviews",
  "owner": "Enkland",
  "fork": true,
  "parent": "ibm-developer-skills-network/expressBookReviews"
}

```

## Question 2 – getallbooks

```
Command:
curl -s http://localhost:5000/

Output:
{
    "1": {
        "author": "Chinua Achebe",
        "title": "Things Fall Apart",
        "reviews": {}
    },
    "2": {
        "author": "Hans Christian Andersen",
        "title": "Fairy tales",
        "reviews": {}
    },
    "3": {
        "author": "Dante Alighieri",
        "title": "The Divine Comedy",
        "reviews": {}
    },
    "4": {
        "author": "Unknown",
        "title": "The Epic Of Gilgamesh",
        "reviews": {}
    },
    "5": {
        "author": "Unknown",
        "title": "The Book Of Job",
        "reviews": {}
    },
    "6": {
        "author": "Unknown",
        "title": "One Thousand and One Nights",
        "reviews": {}
    },
    "7": {
        "author": "Unknown",
        "title": "Njál's Saga",
        "reviews": {}
    },
    "8": {
        "author": "Jane Austen",
        "title": "Pride and Prejudice",
        "reviews": {}
    },
    "9": {
        "author": "Honoré de Balzac",
        "title": "Le Père Goriot",
        "reviews": {}
    },
    "10": {
        "author": "Samuel Beckett",
        "title": "Molloy, Malone Dies, The Unnamable, the trilogy",
        "reviews": {}
    }
}
```

## Question 3 – getbooksbyISBN

```
Command:
curl -s http://localhost:5000/isbn/1

Output:
{"author":"Chinua Achebe","title":"Things Fall Apart","reviews":{}}
```

## Question 4 – getbooksbyauthor

```
Command:
curl -s http://localhost:5000/author/Jane%20Austen

Output:
{"8":{"author":"Jane Austen","title":"Pride and Prejudice","reviews":{}}}
```

## Question 5 – getbooksbytitle

```
Command:
curl -s http://localhost:5000/title/Things%20Fall%20Apart

Output:
{"1":{"author":"Chinua Achebe","title":"Things Fall Apart","reviews":{}}}
```

## Question 6 – getbookreview

```
Command:
curl -s http://localhost:5000/review/1

Output:
{}
```

## Question 7 – register

```
Command:
curl -s -X POST http://localhost:5000/register -H "Content-Type: application/json" -d '{"username":"enko_test","password":"SecurePass123!"}'

Output:
{"message":"User enko_test successfully registered. Now you can login"}
```

## Question 8 – login

```
Command:
curl -s -c cookies.txt -X POST http://localhost:5000/customer/login -H "Content-Type: application/json" -d '{"username":"enko_test","password":"SecurePass123!"}'

Output:
{"message":"User successfully logged in","username":"enko_test"}
```

## Question 9 – reviewadded

```
Command:
curl -s -b cookies.txt -X PUT http://localhost:5000/customer/auth/review/1 -H "Content-Type: application/json" -d '{"review":"An excellent book with an engaging story."}'

Output:
{"message":"Review for ISBN 1 added by enko_test","reviews":{"enko_test":"An excellent book with an engaging story."}}

Command:
curl -s -b cookies.txt -X PUT http://localhost:5000/customer/auth/review/1 -H "Content-Type: application/json" -d '{"review":"Updated: a powerful story about tradition and change."}'

Output:
{"message":"Review for ISBN 1 updated by enko_test","reviews":{"enko_test":"Updated: a powerful story about tradition and change."}}
```

## Question 10 – deletereview

```
Command:
curl -s -b cookies.txt -X DELETE http://localhost:5000/customer/auth/review/1

Output:
{"message":"Review for ISBN 1 by enko_test deleted","reviews":{}}

Command:
curl -s http://localhost:5000/review/1

Output:
{}
```

## Question 11 – general.js

https://github.com/Enkland/expressBookReviews/blob/main/final_project/router/general.js
