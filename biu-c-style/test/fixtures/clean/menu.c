/*****************
 * Name: Dana Levi
 * ID: 123456789
 * Assignment: ex7
 *****************/
#include <stdio.h>
#include <stdbool.h>

#define MENU_SIZE 3
#define EXIT_CHOICE 3

/* Prints the menu */
void printMenu(void);
/* Tells whether the choice is one of the menu items */
bool isValidChoice(int choice);

int main(void)
{
    bool isRunning = true;
    int choice = 0;
    while (isRunning)
    {
        printMenu();
        scanf("%d", &choice);
        if (!isValidChoice(choice))
        {
            printf("Invalid choice\n");
            continue;
        }
        if (choice == EXIT_CHOICE)
        {
            isRunning = false;
        }
    }
    return 0;
}

void printMenu(void)
{
    printf("%s %s\n",
           "1. Add",
           "2. Remove");
}

bool isValidChoice(int choice)
{
    return choice >= 1 && choice <= MENU_SIZE;
}
