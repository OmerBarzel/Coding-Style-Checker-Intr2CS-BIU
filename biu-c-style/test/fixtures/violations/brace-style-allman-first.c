/*****************
 * Name: Test
 * ID: 1
 * Assignment: fixture
 *****************/
#include <stdio.h>

int main(void)
{
    int value = 1;
    if (value > 0) { //>> 6.0.4
        value = 2;
    }
    for (int i = 0; i < 2; i++) { //>> 6.0.4
        value += i;
    }
    return value;
}
