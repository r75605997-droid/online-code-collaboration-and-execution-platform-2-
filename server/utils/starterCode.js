export const SUPPORTED_LANGUAGES = ['c', 'cpp', 'java', 'python', 'javascript'];

export const STARTER_CODE = {
  c: `#include <stdio.h>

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
  cpp: `#include <iostream>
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
  java: `import java.util.Scanner;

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
  python: `import sys

data = sys.stdin.read().strip()
if data:
    print(f"Hello from Python, {data}")
else:
    print("Hello from CodeSync in Python!")
`,
  javascript: `const fs = require('fs');

const input = fs.readFileSync(0, 'utf8').trim();
if (input) {
  console.log(\`Hello from JavaScript, \${input}\`);
} else {
  console.log('Hello from CodeSync in JavaScript!');
}
`,
};

export function getStarterCode(language) {
  return STARTER_CODE[language] || STARTER_CODE.javascript;
}
