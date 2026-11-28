/*****************
 * Name: Test
 * ID: 1
 * Assignment: fixture
 *****************/
#include <stdio.h>

int main(void)
{
    int first = 1; int second = 2; //>> 6.0.1
    first = 2; second = 1; first = 1; //>> 6.0.1
    for (int i = 0; i < 2; i++) first++;
    printf("this is a very very very very very very very very very very very very very very very very long line %d %d\n", first, second); //>> 6.0.3
    return 0;
}
