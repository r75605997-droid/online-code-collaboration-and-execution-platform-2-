export const LANGUAGES = [
  {
    id: 'javascript',
    name: 'JavaScript',
    monacoMode: 'javascript',
    fileName: 'main.js',
    badge: 'JS',
    version: 'Node.js',
    color: 'bg-amber-100 text-amber-800 border-amber-200',
    starterCode: `const fs = require('fs');

const input = fs.readFileSync(0, 'utf8').trim();
if (input) {
  console.log(\`Hello from JavaScript, \${input}\`);
} else {
  console.log('Hello from CodeSync in JavaScript!');
}
`,
  },
  {
    id: 'python',
    name: 'Python',
    monacoMode: 'python',
    fileName: 'main.py',
    badge: 'PY',
    version: 'Python 3',
    color: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    starterCode: `import sys

data = sys.stdin.read().strip()
if data:
    print(f"Hello from Python, {data}")
else:
    print("Hello from CodeSync in Python!")
`,
  },
  {
    id: 'cpp',
    name: 'C++',
    monacoMode: 'cpp',
    fileName: 'main.cpp',
    badge: 'C++',
    version: 'GCC C++17',
    color: 'bg-violet-100 text-violet-800 border-violet-200',
    starterCode: `#include <iostream>
#include <string>

int main() {
    std::string input;
    if (std::getline(std::cin, input) && !input.empty()) {
        std::cout << "Hello from C++, " << input << "\\n";
    } else {
        std::cout << "Hello from CodeSync in C++!\\n";
    }
    return 0;
}
`,
  },
  {
    id: 'c',
    name: 'C',
    monacoMode: 'c',
    fileName: 'main.c',
    badge: 'C',
    version: 'GCC C',
    color: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    starterCode: `#include <stdio.h>

int main() {
    char name[100];
    if (fgets(name, sizeof(name), stdin) != NULL) {
        printf("Hello from C, %s", name);
    } else {
        printf("Hello from CodeSync in C!\\n");
    }
    return 0;
}
`,
  },
  {
    id: 'java',
    name: 'Java',
    monacoMode: 'java',
    fileName: 'Main.java',
    badge: 'JAVA',
    version: 'OpenJDK',
    color: 'bg-teal-100 text-teal-800 border-teal-200',
    starterCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        if (scanner.hasNextLine()) {
            String line = scanner.nextLine();
            System.out.println("Hello from Java, " + line);
        } else {
            System.out.println("Hello from CodeSync in Java!");
        }
        scanner.close();
    }
}
`,
  },
];

export function getLanguageMeta(langId) {
  return LANGUAGES.find((l) => l.id === langId) || LANGUAGES[0];
}
