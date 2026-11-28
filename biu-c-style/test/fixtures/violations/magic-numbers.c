/*****************
 * Name: Test
 * ID: 1
 * Assignment: fixture
 *****************/
#include <stdio.h>

enum Level
{
    LOW = 1,
    HIGH = 10
};

int main(void)
{
    int toBase = 12;
    int deckSize = 52;
    int half = deckSize / 2;
    int negative = -3;
    int primes[] = {2, 3, 5, 7};
    double ratio = 0.5;
    char letter = 97;
    int total = 0;
    toBase = 14;
    toBase = -14;
    total = deckSize * 52; //>> 3.0.5
    total = total + 5; //>> 3.0.5
    if (total > 100) //>> 3.0.5
    {
        total = 0;
    }
    if (letter == 97) //>> 3.0.5
    {
        total = 1;
    }
    ratio = ratio * 3.14; //>> 3.0.5
    ratio = ratio + 1.0 + 2.0;
    total = total & 0xFF; //>> 3.0.5
    for (int i = 0; i < 10; i++) //>> 3.0.5
    {
        total += i;
    }
    switch (total)
    {
        case 7:
            printf("seven\n");
            break;
        case 1 + 3:
            break;
        default:
            break;
    }
    printf("%d %d %d %d %d\n", half, negative, primes[1], LOW + HIGH, 42); //>> 3.0.5
    return toBase;
}
