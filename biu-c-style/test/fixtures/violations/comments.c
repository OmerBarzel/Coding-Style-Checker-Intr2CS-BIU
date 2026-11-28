/*****************
 * Name: Test
 * ID: 1
 * Assignment: fixture
 *****************/
#include <stdio.h>

/* Prints a message */
void documented(void);
void undocumented(void);

int main(void)
{
    int value = 1;
    value = 2; // a trailing comment //>> 5.0.4
    // first line of a long comment //>> 5.0.4
    // second line of the same comment
    value = 1;
  /* wrongly indented comment */ //>> 5.0.4 6.0.2
    value = 2;
    /* תגובה בעברית */ //>> 5.0.1
    value = 1;
    // a correct single-line comment
    value = 2;
    documented();
    undocumented();
    return value;
}

void documented(void)
{
    printf("hello\n");
}

void undocumented(void) //>> 5.0.3
{
    printf("bye\n");
}
