/*****************
 * Name: Test
 * ID: 1
 * Assignment: fixture
 *****************/
#include <stdio.h>
#include <stdbool.h>

/* Checks the number */
bool checkNumber(int number);
/* Tells whether the number is even */
bool isEven(int number);
/* Checks the number */
int checkPositive(int number);
/* Tells whether the number is odd */
int isOdd(int number);
/* Returns the larger value */
int maxOf(int first, int second);
/* Returns a status code */
int process(int number);

int main(void)
{
    bool done = false; //>> 2.0.4
    bool isReady = true;
    int found = 0; //>> 2.0.4
    int isOk = 1;
    int count = 0;
    int total = 0;
    int choice = 1;
    int valid = 0; //>> 2.0.4
    for (int i = 0; i < 2; i++)
    {
        count++;
        total = total + i;
        if (i == 1)
        {
            found = 1;
        }
    }
    valid = total > count;
    scanf("%d", &choice);
    isOk = 0;
    done = checkNumber(total) && isEven(count);
    printf("%d %d %d\n", found, isOk, valid);
    printf("%d %d %d %d\n", checkPositive(total), isOdd(count), maxOf(1, 2), process(choice));
    return isReady;
}

bool checkNumber(int number) //>> 2.0.4
{
    return number > 0;
}

bool isEven(int number)
{
    return number % 2 == 0;
}

int checkPositive(int number) //>> 2.0.4
{
    if (number > 0)
    {
        return 1;
    }
    return 0;
}

int isOdd(int number)
{
    return number % 2 == 1;
}

int maxOf(int first, int second)
{
    return first > second ? first : second;
}

int process(int number)
{
    if (number == 1)
    {
        return -1;
    }
    return 0;
}
